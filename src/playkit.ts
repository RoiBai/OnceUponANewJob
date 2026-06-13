import { PlayKitSDK, type ChatClient } from "playkit-sdk";

const gameId = cleanEnv(import.meta.env.VITE_PLAYKIT_GAME_ID);
const developerToken = cleanEnv(import.meta.env.VITE_PLAYKIT_DEVELOPER_TOKEN);
const playerToken = cleanEnv(import.meta.env.VITE_PLAYKIT_PLAYER_TOKEN);
const baseURL = cleanEnv(import.meta.env.VITE_PLAYKIT_BASE_URL);
const chatModel = cleanEnv(import.meta.env.VITE_PLAYKIT_CHAT_MODEL) || "gemini-2.5-flash";
const aiProvider = cleanEnv(import.meta.env.VITE_AI_PROVIDER) || "newapi";

export type AiModelProfile = "default" | "phone" | "story";

let chatPromise: Promise<ChatClient | null> | null = null;

export function hasPlayKitConfig() {
  return aiProvider === "playkit" && Boolean(gameId && (developerToken || playerToken));
}

export async function requestPlayKitJson<T>(system: string, user: string): Promise<T> {
  const chat = await getChatClient();
  if (!chat) throw new Error("PlayKit chat client unavailable.");
  const reply = await chat.chat(user, system);
  return parseJson(reply) as T;
}

export async function requestFallbackApiJson<T>(system: string, user: string, modelProfile: AiModelProfile = "default"): Promise<T> {
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      temperature: 0.72,
      responseFormatJson: true,
      modelProfile
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail);
  }

  const data = (await response.json()) as { content?: string };
  return parseJson(data.content || "{}") as T;
}

export async function requestFallbackApiImage(prompt: string, size = "1024x1024"): Promise<{ imageUrl?: string; model?: string }> {
  const response = await fetch("/api/ai/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, size })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail);
  }

  return (await response.json()) as { imageUrl?: string; model?: string };
}

async function getChatClient() {
  if (!chatPromise) {
    chatPromise = initializeChatClient().catch((error) => {
      console.warn("PlayKit SDK 初始化失败。", error);
      return null;
    });
  }

  return chatPromise;
}

async function initializeChatClient() {
  if (!gameId) throw new Error("Missing PlayKit Game ID.");

  const sdk = new PlayKitSDK({
    gameId,
    developerToken,
    playerToken,
    baseURL,
    defaultChatModel: chatModel,
    defaultImageModel: "flux-1-schnell",
    debug: import.meta.env.DEV,
    developerTokenFallback: { enabled: true }
  });

  await sdk.initialize();
  return sdk.createChatClient(chatModel);
}

function parseJson(reply: string) {
  try {
    return JSON.parse(reply);
  } catch {
    const match = reply.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("AI response is not JSON.");
    return JSON.parse(match[0]);
  }
}

function cleanEnv(value: string | undefined) {
  if (!value || value.startsWith("replace-with")) return undefined;
  return value;
}
