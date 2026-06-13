import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 8787);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../dist");

app.use(express.json({ limit: "1mb" }));

app.post("/api/ai/chat", async (req, res) => {
  const baseUrl = cleanBaseUrl(process.env.NEWAPI_BASE_URL);
  const apiKey = process.env.NEWAPI_API_KEY;
  const { messages, temperature = 0.7, responseFormatJson = false, modelProfile = "default" } = req.body ?? {};
  const modelConfig = resolveChatModelConfig(modelProfile);

  if (!baseUrl || !apiKey || apiKey.startsWith("replace-with")) {
    res.status(503).json({ error: "NewAPI is not configured." });
    return;
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages is required." });
    return;
  }

  try {
    const result = await requestChatCompletion({
      apiKey,
      baseUrl,
      models: unique([modelConfig.model, ...modelConfig.fallbackModels]),
      messages,
      responseFormatJson,
      temperature
    });
    res.json(result);
  } catch (error) {
    res.status(502).json({
      error: "NewAPI proxy failed.",
      detail: error instanceof Error ? error.message : String(error)
    });
  }
});

app.post("/api/ai/image", async (req, res) => {
  const baseUrl = cleanBaseUrl(process.env.NEWAPI_BASE_URL);
  const apiKey = process.env.NEWAPI_API_KEY;
  const model = process.env.NEWAPI_IMAGE_MODEL || "gpt-image-1";
  const fallbackModels = (process.env.NEWAPI_IMAGE_FALLBACK_MODELS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const { prompt, size = "1024x1024" } = req.body ?? {};

  if (!baseUrl || !apiKey || apiKey.startsWith("replace-with")) {
    res.status(503).json({ error: "Image API is not configured." });
    return;
  }

  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "prompt is required." });
    return;
  }

  try {
    const result = await requestImageGeneration({
      apiKey,
      baseUrl,
      models: unique([model, ...fallbackModels]),
      prompt,
      size
    });
    res.json(result);
  } catch (error) {
    res.status(502).json({
      error: "Image proxy failed.",
      detail: error instanceof Error ? error.message : String(error)
    });
  }
});

app.use(express.static(distDir));

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});

function cleanBaseUrl(value) {
  if (!value) return "";
  const trimmed = value.replace(/\/$/, "");
  return trimmed.endsWith("/v1") ? trimmed : `${trimmed}/v1`;
}

function resolveChatModelConfig(profile) {
  if (profile === "phone") {
    return {
      model: process.env.NEWAPI_PHONE_MODEL || "gpt-5-mini",
      fallbackModels: parseModelList(process.env.NEWAPI_PHONE_FALLBACK_MODELS || "gpt-4.1,gpt-4o-mini")
    };
  }

  if (profile === "story") {
    return {
      model: process.env.NEWAPI_STORY_MODEL || "gpt-5",
      fallbackModels: parseModelList(process.env.NEWAPI_STORY_FALLBACK_MODELS || "gpt-5-chat-latest,gpt-4.1")
    };
  }

  return {
    model: process.env.NEWAPI_MODEL || "gpt-5",
    fallbackModels: parseModelList(process.env.NEWAPI_FALLBACK_MODELS || "")
  };
}

function parseModelList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function requestChatCompletion({ apiKey, baseUrl, models, messages, responseFormatJson, temperature }) {
  let lastError = "";

  for (const model of models) {
    let modelError = "";
    const payloads = [
      {
        model,
        messages,
        temperature,
        ...(responseFormatJson ? { response_format: { type: "json_object" } } : {})
      },
      {
        model,
        messages,
        ...(responseFormatJson ? { response_format: { type: "json_object" } } : {})
      },
      {
        model,
        messages,
        temperature
      },
      {
        model,
        messages
      }
    ];

    for (const payload of payloads) {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      if (response.ok) {
        const data = JSON.parse(text);
        return { content: data.choices?.[0]?.message?.content ?? "", model };
      }

      lastError = text;
      modelError = text;
      if (
        text.includes("response_format") ||
        text.includes("unsupported_parameter") ||
        text.includes("unknown parameter") ||
        text.includes("temperature")
      ) {
        continue;
      }
      break;
    }

    if (!modelError.includes("model_not_found") && !modelError.includes("无可用渠道")) break;
  }

  throw new Error(lastError || "No NewAPI model succeeded.");
}

async function requestImageGeneration({ apiKey, baseUrl, models, prompt, size }) {
  let lastError = "";

  for (const model of models) {
    const payloads = [
      { model, prompt, size, n: 1, response_format: "b64_json" },
      { model, prompt, size, n: 1 }
    ];

    for (const payload of payloads) {
      const response = await fetch(`${baseUrl}/images/generations`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      if (response.ok) {
        const data = JSON.parse(text);
        const image = data.data?.[0] || data.output?.[0] || {};
        if (image.b64_json) return { imageUrl: `data:image/png;base64,${image.b64_json}`, model };
        if (image.url) return { imageUrl: image.url, model };
        if (image.result) return { imageUrl: image.result, model };
        throw new Error("Image API returned no image.");
      }

      lastError = text;
      if (
        text.includes("response_format") ||
        text.includes("unsupported_parameter") ||
        text.includes("unknown parameter")
      ) {
        continue;
      }
      break;
    }

    if (!lastError.includes("model_not_found") && !lastError.includes("无可用渠道")) break;
  }

  throw new Error(lastError || "No image model succeeded.");
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}
