import { assetPrompts } from "../data/assetsPrompts";
import { fallbackSettlement, mockLevel } from "../data/mockLevel";
import { hasPlayKitConfig, requestFallbackApiImage, requestFallbackApiJson, requestPlayKitJson, type AiModelProfile } from "../playkit";
import type {
  FairyTaleEpilogue,
  FairyTaleIllustration,
  FollowUpOption,
  ForestRumorRequest,
  ForestRumorResult,
  FocusKey,
  LevelContent,
  MagicPotion,
  NpcServiceReplyRequest,
  NpcServiceReplyResult,
  OutfitRequest,
  OutfitPlacement,
  OutfitResult,
  PhoneReplyRequest,
  PhoneReplyResult,
  PreparedInfoRequest,
  PreparedInfoResult,
  ResultSummary,
  SettlementEvaluation,
  RoundtableLine,
  VisitorReactionRequest,
  VisitorReactionResult,
  WeekEventRequest,
  WeekEventScene
} from "../types";

export type WolfPrepProblem = {
  id: string;
  text: string;
  focus: FocusKey;
  scienceTag: string;
};

export type AgentTrialDirectorRequest = {
  levelId: string;
  day: number;
  protagonistName: string;
  jobName: string;
  visitors: Array<{
    id: string;
    shortName: string;
    focus: FocusKey;
    trust: number;
    bias: number;
    fact: string;
    caseSummary?: string;
    lastScore?: number;
  }>;
  dayEvents: Array<{
    visitorId: string;
    shortName: string;
    score: number;
    response: string;
  }>;
  eventNight?: boolean;
};

export type AgentTrialDirectorPacket = {
  briefs: Array<{
    visitorId: string;
    belief: string;
    hiddenNeed: string;
    suggestedResponse: "empathy" | "fact" | "action";
    line: string;
  }>;
  nightOptions: Array<{
    id: string;
    text: string;
    targetResponse: "empathy" | "fact" | "action" | "gift";
  }>;
  broadcastLines: string[];
  eventLine?: string;
  directorNote: string;
};

export async function loadLevelContent(): Promise<LevelContent> {
  const system = "你是独立游戏内容设计师。输出有效 JSON。中文短句，适合像素小游戏 UI。";
  const user =
    "为《反派再就业事务所》第一关生成短文案微调。只返回 JSON：openingLines 三句；visitors 五个对象，id 为 rabbit_mom/squirrel_courier/hedgehog_complainant/deer_student/crow_critic，字段 line/fact/initialBias/initialLike。每句不超过18字。";

  try {
    const aiLevel = await requestAiJson<Partial<LevelContent>>(system, user, 2500, 3000);
    return mergeLevelContent(mockLevel, aiLevel);
  } catch (error) {
    console.warn("AI 关卡内容生成失败，使用 mock。", error);
    return mockLevel;
  }
}

export async function generateWolfBubble(context: string, protagonistName = "大灰狼"): Promise<string> {
  const fallback = fallbackBubble(context);
  const system = `你是温柔的${protagonistName}台词生成器。只返回 JSON。`;
  const user = JSON.stringify({
    request: `生成${protagonistName}一句短气泡台词。`,
    context,
    format: "JSON: {\"line\":\"不超过14个中文字符\"}"
  });

  try {
    const result = await requestAiJson<{ line?: string }>(system, user, 1800, 2200);
    return shortText(result.line, fallback, 14);
  } catch {
    return fallback;
  }
}

export async function generateVisitorReaction(request: VisitorReactionRequest): Promise<VisitorReactionResult> {
  const fallback = fallbackVisitorReaction(request);
  const system =
    "你是《反派再就业事务所》的实时玩法文案 AI。只返回 JSON。文本必须很短，像像素小游戏气泡，不要长故事。";
  const user = JSON.stringify({
    request: "根据客户偏见来源和路上道具，生成客户一句反应、一个偏见改变原因、以及小幅数值修正。",
    scene: {
      visitor: request.visitorName,
      concern: request.focus,
      fact: request.visitorFact,
      currentLine: request.visitorLine,
      card: request.cardName,
      cardEffect: request.cardEffect,
      cardKind: request.cardKind,
      cardMessage: request.cardMessage,
      cardReason: request.cardReason,
      sourceTags: request.sourceTags,
      matched: request.isMatched
    },
    rules: [
      "line 不超过14个中文字符",
      "reason 不超过18个中文字符",
      "biasDelta 为 -12 到 4 的整数，负数表示偏见下降",
      "likeDelta 为 -3 到 8 的整数",
      "如果公告栏/传单/短信解释主角的岗位训练或真实职责，可以合理降低偏见",
      "可以把 nextFocus 改成 appearance/voice/efficiency/evidence/comfort 之一，表示客户需求被重塑",
      "needLine 不超过16个中文字符，表示客户现在想找主角帮什么忙"
    ],
    format: "{\"line\":\"短台词\",\"reason\":\"短原因\",\"biasDelta\":-8,\"likeDelta\":2,\"nextFocus\":\"comfort\",\"needLine\":\"请先安抚孩子\"}"
  });

  try {
    const result = await requestAiJson<Partial<VisitorReactionResult>>(system, user, 2200, 2600);
    return normalizeVisitorReaction(result, fallback);
  } catch (error) {
    console.warn("AI 客户反应生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateNpcServiceReply(request: NpcServiceReplyRequest): Promise<NpcServiceReplyResult> {
  const fallback = fallbackNpcServiceReply(request);
  const system =
    "你是《反派再就业事务所》的 NPC agent。只返回 JSON。你必须根据玩家本轮柜台服务表现改写 NPC 回答和下一句，短、具体、像游戏气泡。";
  const user = JSON.stringify({
    request: "根据柜台回应小游戏表现，生成 NPC 下一句回答。不要写成长故事。",
    scene: {
      visitor: request.visitorName,
      fact: request.visitorFact,
      focus: request.focus,
      currentStoryLine: request.storyLine,
      plannedNextLine: request.nextStoryLine,
      storyStep: request.storyStep + 1,
      totalStorySteps: request.totalStorySteps,
      relationshipHint: request.relationshipHint || "",
      agentMemory: request.agentMemory
        ? {
            mood: request.agentMemory.mood,
            belief: request.agentMemory.belief,
            concern: request.agentMemory.concern,
            caseSummary: request.agentMemory.caseSummary,
            secret: request.agentMemory.secret,
            trust: request.agentMemory.trust
          }
        : undefined,
      heardRumors: request.heardRumors || [],
      isFinal: request.isFinal
    },
    playerPerformance: {
      accuracy: Math.round(request.accuracy * 100),
      misses: request.misses,
      timeUsed: Number(request.timeUsed.toFixed(1)),
      timeLeft: Number(request.timeLeft.toFixed(1)),
      queueWait: Math.round(request.queueWait),
      serviceQuality: request.serviceQuality
    },
    rules: [
      "line 不超过18个中文字符，是 NPC 直接说的话",
      "reason 不超过18个中文字符，说明他为什么这样反应",
      "如果准确率高且快，NPC 更信任、更愿意说秘密",
      "如果本轮输入错太多或本轮输入太慢，NPC 可以怀疑、改口、保留信息",
      "如果 relationshipHint 提到双方准备惊喜，不要直接剧透给另一方，但可以表现紧张或保密",
      "必须围绕 agentMemory.caseSummary 和 plannedNextLine，不要突然换故事",
      "如果 heardRumors 存在，NPC 可以轻微受影响，但不能忘记自己的委托",
      "如果 plannedNextLine 存在，nextLine 必须改写它，保留原意但换成更有角色性的一句",
      "biasDelta 为 -8 到 6 的整数，负数表示偏见下降",
      "likeDelta 为 -5 到 8 的整数",
      "nextLine 可选，不超过20字，用于替换下一轮故事句"
    ],
    format: "{\"line\":\"短回答\",\"reason\":\"短原因\",\"biasDelta\":-3,\"likeDelta\":4,\"nextLine\":\"下一句\"}"
  });

  try {
    const result = await requestAiJson<Partial<NpcServiceReplyResult>>(system, user, 1800, 2400);
    return normalizeNpcServiceReply(result, fallback);
  } catch (error) {
    console.warn("AI 柜台回复生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generatePreparedInfo(request: PreparedInfoRequest): Promise<PreparedInfoResult> {
  const fallback = fallbackPreparedInfo(request);
  const system = "你是像素游戏里的多智能体信息板设计师。只返回 JSON，中文短句，不要长段落。";
  const user = JSON.stringify({
    request: "玩家选择了素材词，请合成一张可投放到路上的信息卡。",
    infoKind: request.kind,
    targetFocus: request.targetFocus,
    sourceTags: request.sourceTags,
    scene: request.scenario || "森林热线第一印象",
    protagonist: request.protagonistName || "大灰狼",
    job: request.jobName || "森林便民热线接线员",
    lane: request.lane + 1,
    col: request.col + 1,
    rules: [
      "name 不超过6个中文字符",
      "message 不超过22个中文字符，必须像真实公告/传单/短信正文",
      "不要输出“安抚：安抚练习”或“科普：獠牙科普”这种标签",
      "要写具体内容，例如“科普时间：狼牙会自然换新”",
      "reason 不超过18个中文字符，说明为什么会改变客户想法",
      "effectText 不超过12个中文字符，像数值提示",
      "targetFocus 必须是 appearance/voice/efficiency/evidence/comfort"
    ],
    format: "{\"name\":\"短名\",\"message\":\"短信息\",\"reason\":\"短原因\",\"effectText\":\"偏见-10\",\"targetFocus\":\"evidence\"}"
  });

  try {
    const result = await requestAiJson<Partial<PreparedInfoResult>>(system, user, 2200, 2800);
    return normalizePreparedInfo(result, fallback);
  } catch (error) {
    console.warn("AI 信息卡生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateSettlementEvaluation(result: ResultSummary, level: LevelContent = mockLevel): Promise<SettlementEvaluation> {
  const system = "你是温柔、幽默的童话招聘官。输出 JSON，不要 markdown。";
  const user = JSON.stringify({
    request: `生成《反派再就业事务所》${level.chapter}结算故事。重点是小动物圆桌讨论${level.protagonist.name}的${level.protagonist.jobTitle}试岗经历。`,
    result,
    speakers: level.visitors.slice(0, 6).map((visitor) => visitor.shortName),
    format:
      "JSON: recruiter/wolf/advisor/decision 每句不超过18个中文字符；roundtable 为3到5个对象，speaker为上述之一，line不超过18个中文字符。"
  });

  try {
    const evaluation = await requestAiJson<Partial<SettlementEvaluation>>(system, user, 3000, 4000);
    return normalizeSettlement(evaluation);
  } catch (error) {
    console.warn("AI 结算评价生成失败，使用 mock。", error);
    return fallbackByStars(result, level);
  }
}

export async function generateFairyTaleEpilogue(result: ResultSummary, level: LevelContent = mockLevel): Promise<FairyTaleEpilogue> {
  const fallback = fallbackFairyTaleEpilogue(result, level);
  const variationSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const system =
    "你是教育游戏《反派再就业事务所》的童话作家 agent。只返回 JSON。要写正常长度的教育童话，温柔、有情节、有反思，但不要说教。";
  const user = JSON.stringify({
    request: `根据这一局真实试岗经历，写一篇新的教育童话，用来反思偏见如何形成、如何被事实和倾听慢慢改写。本关主角是${level.protagonist.name}，岗位是${level.protagonist.jobTitle}。`,
    variationSeed,
    result: {
      averageScore: result.averageScore,
      stars: result.stars,
      bestCardName: result.bestCardName,
      weekProcess: result.weekProcess
        ? {
            days: result.weekProcess.days.map((day) => ({
              day: day.day,
              averageScore: day.averageScore,
              served: day.served.slice(0, 4).map((visitor) => visitor.shortName || visitor.name)
            })),
            eventTitle: result.weekProcess.eventTitle,
            social: Object.values(result.weekProcess.social).slice(0, 8).map((record) => ({
              visitorId: record.visitorId,
              trust: record.trust,
              biasShift: record.biasShift,
              contactCount: record.contactCount,
              clues: record.clues.slice(-2)
            })),
            voteLines: result.weekProcess.voteLines.map((line) => ({ speaker: line.speaker, line: line.line }))
          }
        : undefined,
      served: result.served.slice(0, 8).map((visitor) => {
        const type = level.visitors.find((item) => item.id === visitor.visitorId);
        return {
          name: visitor.shortName || visitor.name,
          score: visitor.score,
          focus: visitor.focus,
          serviceLabel: visitor.serviceLabel,
          sharedSecret: visitor.sharedSecret,
          caseSummary: type?.caseSummary || type?.line,
          firstStory: type?.story?.[0],
          secret: visitor.sharedSecret ? type?.secret : undefined
        };
      })
    },
    rules: [
      "必须具体提到本局出现的 3 到 5 位不同小动物，不要重复同一个角色",
      "不要写“某某说他接得稳”这种模板句",
      `必须写出：旧童话/传闻造成误解，${level.protagonist.name}如何接待，至少两个小动物如何改变或仍犹豫，最后留下一个温柔反思`,
      result.weekProcess ? "必须按一周结构写：第一天警戒、几天试岗、第四晚活动或夜间回信、第五天投票" : "如果没有一周数据，就按单次试岗写",
      "核心教育意义：传闻、事实和本人经历要分开；先听完再判断",
      "title 不超过14字",
      "subtitle 不超过24字",
      "headline 不超过20字，像故事章标题",
      "pages 为4到6段，每段60到110个中文字符，像完整童话段落，不要太短",
      "bubbles 为4到6句，和 pages 顺序对应，每句不超过18字，像角色头顶短气泡",
      "lesson 不超过36字",
      "closingLine 不超过22字"
    ],
    format:
      "{\"title\":\"新童话标题\",\"subtitle\":\"副标题\",\"headline\":\"章节标题\",\"pages\":[\"完整段落一\",\"完整段落二\",\"完整段落三\",\"完整段落四\"],\"bubbles\":[\"短气泡一\",\"短气泡二\",\"短气泡三\",\"短气泡四\"],\"lesson\":\"反思句\",\"closingLine\":\"合书句\"}"
  });

  try {
    const resultJson = await requestAiJson<Partial<FairyTaleEpilogue>>(system, user, 4200, 5200, { modelProfile: "story" });
    return normalizeFairyTaleEpilogue(resultJson, fallback);
  } catch (error) {
    console.warn("AI 新童话生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateFairyTaleIllustration(
  epilogue: FairyTaleEpilogue,
  pageText: string,
  index: number,
  result: ResultSummary,
  level: LevelContent = mockLevel
): Promise<FairyTaleIllustration> {
  const prompt = buildFairyTaleIllustrationPrompt(epilogue, pageText, index, result, level);
  const fallback: FairyTaleIllustration = {
    index,
    prompt,
    caption: illustrationCaption(index, result)
  };

  try {
    const image = await withTimeout(requestFallbackApiImage(prompt, "512x512"), 22000);
    return { ...fallback, imageUrl: image.imageUrl };
  } catch (error) {
    console.warn("AI 童话插图生成失败，使用像素占位。", error);
    return fallback;
  }
}

export async function generateForestRumor(request: ForestRumorRequest): Promise<ForestRumorResult> {
  const fallback = fallbackForestRumor(request);
  const system = "你是《反派再就业事务所》的森林传闻 agent。只返回 JSON。短句，像小动物排队时听到的消息。";
  const user = JSON.stringify({
    request: "根据刚服务完的 NPC 体验，生成一条会影响后续客户的森林传闻。",
    scene: {
      visitor: request.visitorName,
      caseSummary: request.caseSummary,
      secret: request.sharedSecret ? request.secret : "",
      score: request.score,
      serviceLabel: request.serviceLabel,
      focus: request.focus
    },
    rules: [
      "line 不超过20个中文字符，像排队小动物会听到的一句话",
      "tone 必须是 support/doubt/neutral",
      "高分更支持大灰狼，低分更怀疑",
      "不要剧透秘密，只能暗示体验",
      "biasDelta 为 -8 到 6 的整数",
      "likeDelta 为 -4 到 8 的整数",
      "focus 可选，必须是 appearance/voice/efficiency/evidence/comfort"
    ],
    format: "{\"line\":\"兔妈妈说他很耐心\",\"tone\":\"support\",\"biasDelta\":-5,\"likeDelta\":4,\"focus\":\"comfort\"}"
  });

  try {
    const result = await requestAiJson<Partial<ForestRumorResult>>(system, user, 1800, 2400);
    return normalizeForestRumor(result, fallback);
  } catch (error) {
    console.warn("AI 森林传闻生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generatePhoneFollowUpOptions(request: PhoneReplyRequest): Promise<FollowUpOption[]> {
  const fallback = fallbackPhoneOptions(request);
  const variationSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const system = "你是《反派再就业事务所》的森林手机对话 agent。只返回 JSON。为玩家生成四个可点击短句。";
  const user = JSON.stringify({
    request: "根据 NPC 的人设、秘密/病情/委托和当前关系，生成四个可以发送的消息选项。",
    variationSeed,
    scene: {
      protagonist: request.protagonistName,
      job: request.jobName,
      npc: request.visitorName,
      fact: request.visitorFact,
      line: request.visitorLine,
      secret: request.visitorSecret || "",
      caseSummary: request.caseSummary || "",
      focus: request.focus,
      relationshipHints: request.relationshipHints || [],
      eventTitle: request.eventTitle || "",
      eventClue: request.eventClue || "",
      history: request.history.slice(-6)
    },
    rules: [
      "必须返回 4 个选项",
      "每个 text 不超过24个中文字符",
      "选项要明显不同：安慰、追问、拿出事实、送礼/关心",
      "不能像客服模板，要像主角在手机里认真 follow up",
      "不要重复 history 里已经出现过的句子，也不要只替换一两个字",
      "每一轮都要推进一点新信息：症状细节、秘密、关系线、礼物偏好或事件线索",
      "tone 必须是 comfort/ask/fact/gift"
    ],
    format: "{\"options\":[{\"id\":\"a\",\"text\":\"短句\",\"tone\":\"comfort\"}]}"
  });

  try {
    const result = await requestAiJson<{ options?: Partial<FollowUpOption>[] }>(system, user, 12000, 18000, { modelProfile: "phone" });
    return normalizePhoneOptions(result.options, fallback);
  } catch (error) {
    console.warn("AI 手机选项生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generatePhoneReply(request: PhoneReplyRequest): Promise<PhoneReplyResult> {
  const fallback = fallbackPhoneReply(request);
  const variationSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const system = "你是《反派再就业事务所》的 NPC 手机回复 agent。只返回 JSON。回复要符合 NPC 人设和刚刚收到的信息。";
  const user = JSON.stringify({
    request: "根据玩家发送的短句或礼物，生成 NPC 的手机回复，并给出关系/偏见变化。",
    variationSeed,
    scene: {
      protagonist: request.protagonistName,
      job: request.jobName,
      npc: request.visitorName,
      fact: request.visitorFact,
      line: request.visitorLine,
      secret: request.visitorSecret || "",
      caseSummary: request.caseSummary || "",
      focus: request.focus,
      relationshipHints: request.relationshipHints || [],
      eventTitle: request.eventTitle || "",
      eventClue: request.eventClue || "",
      selectedText: request.selectedText || "",
      giftName: request.giftName || "",
      giftTags: request.giftTags || [],
      history: request.history.slice(-8)
    },
    rules: [
      "reply 不超过42个中文字符，但要有角色性",
      "如果礼物贴合秘密/病情/事件喜好，回复更开心",
      "如果消息太冒进，回复可以保留一点距离",
      "不要重复 history 中已经说过的回复或线索",
      "必须根据 selectedText 或 giftName 具体回应，不要只说泛泛的安心/谢谢",
      "trustDelta 为 -2 到 8 的整数",
      "biasDelta 为 -8 到 3 的整数，负数表示偏见下降",
      "clue 可选，不超过24字，可以透露和其他 NPC 的关系或喜好"
    ],
    format: "{\"reply\":\"手机回复\",\"trustDelta\":4,\"biasDelta\":-3,\"clue\":\"短线索\"}"
  });

  try {
    const result = await requestAiJson<Partial<PhoneReplyResult>>(system, user, 12000, 18000, { modelProfile: "phone" });
    return normalizePhoneReply(result, fallback);
  } catch (error) {
    console.warn("AI 手机回复生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateWeekEventScene(request: WeekEventRequest): Promise<WeekEventScene> {
  const fallback = fallbackWeekEventScene(request);
  const system =
    "你是《反派再就业事务所》的森林社交活动 agent。只返回 JSON。根据五天试岗中的关系值、偏见值和当天表现生成短活动对话。";
  const user = JSON.stringify({
    request: "生成第四天晚上的活动片段。要能看出小动物之间彼此影响，不要写模板群聊。",
    scene: request,
    rules: [
      "title 不超过14个中文字符",
      "setup 不超过42个中文字符，说明活动发生在哪里和为什么",
      "hostLine 不超过28个中文字符，是主持者的一句口语化开场",
      "lines 为 4 到 6 句，每句 speaker 必须来自 invited 的 shortName 或主角名，每句 line 不超过30字",
      "高 trust、低 bias 的角色可以替主角说一句好话，低 trust、高 bias 的角色会犹豫",
      "如果某个角色和另一个角色有关，可以自然提到介绍朋友、一起参加或互相提醒",
      "impacts 为 3 到 6 个对象，trustDelta -3 到 8，biasDelta -8 到 4，负数表示偏见下降",
      "不要出现分数、AI、系统、模型等词"
    ],
    format:
      "{\"title\":\"活动标题\",\"setup\":\"活动说明\",\"hostLine\":\"主持者开场\",\"lines\":[{\"speakerId\":\"id\",\"speaker\":\"短名\",\"className\":\"class\",\"line\":\"短句\"}],\"impacts\":[{\"visitorId\":\"id\",\"trustDelta\":4,\"biasDelta\":-3}]}"
  });

  try {
    const result = await requestAiJson<Partial<WeekEventScene>>(system, user, 9000, 14000, { modelProfile: "phone" });
    return normalizeWeekEventScene(result, fallback, request);
  } catch (error) {
    console.warn("AI 一周活动生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateAgentTrialDirectorPacket(request: AgentTrialDirectorRequest): Promise<AgentTrialDirectorPacket> {
  const fallback = fallbackAgentTrialDirectorPacket(request);
  const system =
    "你是《反派再就业事务所》的多智能体导演。只返回 JSON。你维护每个小动物的信念、偏见、信任和隐藏需求，输出短句给像素游戏 UI。";
  const user = JSON.stringify({
    request: "根据当天试岗和每个小动物状态，生成新的 agent 信念包。要短、具体、有角色性。",
    scene: request,
    rules: [
      "briefs 每个 visitor 一个，belief/hiddenNeed/line 都不超过22个中文字符",
      "suggestedResponse 只能是 empathy/fact/action",
      "nightOptions 4个，text 不超过18个中文字符，targetResponse 为 empathy/fact/action/gift",
      "broadcastLines 3到5句，每句不超过24个中文字符，像森林里互相转述的短消息",
      "eventNight 为 true 时 eventLine 不超过28字，必须体现谁愿意介绍朋友或谁仍然犹豫",
      "directorNote 不超过26字",
      "不要出现 AI、模型、分数、系统 等词"
    ],
    format:
      "{\"briefs\":[{\"visitorId\":\"id\",\"belief\":\"短信念\",\"hiddenNeed\":\"隐藏需求\",\"suggestedResponse\":\"empathy\",\"line\":\"角色短句\"}],\"nightOptions\":[{\"id\":\"n1\",\"text\":\"短选项\",\"targetResponse\":\"fact\"}],\"broadcastLines\":[\"短消息\"],\"eventLine\":\"活动线\",\"directorNote\":\"短提示\"}"
  });

  try {
    const packet = await requestAiJson<Partial<AgentTrialDirectorPacket>>(system, user, 2500, 6500, { modelProfile: "phone" });
    return normalizeAgentTrialDirectorPacket(packet, fallback, request);
  } catch (error) {
    console.warn("AI 导演包生成较慢，使用即时本地包。", error);
    return fallback;
  }
}

export async function generateAssetPrompts() {
  return assetPrompts;
}

export async function generateWolfPrepProblems(level: LevelContent = mockLevel): Promise<WolfPrepProblem[]> {
  const fallback = shuffledPrepProblems(level);
  const system = "你是像素游戏的关卡策划。只返回 JSON，短句，不要解释。";
  const user = JSON.stringify({
    request: `为${level.protagonist.name}的${level.protagonist.jobTitle}试岗准备阶段生成 4 个可点击问题气泡。`,
    scene: level.prepCopy.infoContext,
    rules: [
      `每个 text 不超过18个中文字符，像${level.protagonist.shortName}目前被误解或担心的问题`,
      "focus 必须是 appearance/voice/efficiency/evidence/comfort",
      "scienceTag 不超过8个中文字符，可用于科普公告",
      "每次尽量换不同角度"
    ],
    format: "{\"problems\":[{\"id\":\"fang\",\"text\":\"獠牙会吓到小朋友\",\"focus\":\"appearance\",\"scienceTag\":\"獠牙科普\"}]}"
  });

  try {
    const result = await requestAiJson<{ problems?: WolfPrepProblem[] }>(system, user, 1800, 2200);
    const problems = Array.isArray(result.problems)
      ? result.problems
          .slice(0, 4)
          .map((item, index) => ({
            id: shortText(item.id, `problem-${index}`, 16),
            text: shortText(item.text, fallback[index]?.text, 18),
            focus: normalizeFocus(item.focus, fallback[index]?.focus || "appearance") || "appearance",
            scienceTag: shortText(item.scienceTag, fallback[index]?.scienceTag, 8)
          }))
      : [];
    return problems.length >= 3 ? problems : fallback;
  } catch {
    return fallback;
  }
}

export async function generateMagicPotions(level: LevelContent = mockLevel): Promise<MagicPotion[]> {
  const fallback = shuffledMagicPotions(level);
  const system = "你是像素游戏的魔法药水设计师。只返回 JSON。中文短句，温柔、有生活建议感。";
  const user = JSON.stringify({
    request: `为${level.protagonist.name}的${level.protagonist.jobTitle}试岗生成 4 瓶正向魔法药水。每瓶像一条生活建议或小故事，喝下后改变本局数值。`,
    rules: [
      "name 不超过7个中文字符",
      "story 1句，不超过28个中文字符，要像小故事或生活建议，不要空泛鸡汤",
      "effectText 不超过14个中文字符",
      "cost 为 3 到 6 的整数",
      "color 必须是 green/blue/gold/pink/purple",
      "effects 只能包含 appearanceAffinity/voiceWarmth/professionalism，数值 0 到 12，至少一个为正"
    ],
    format:
      "{\"potions\":[{\"id\":\"p1\",\"name\":\"茶香勇气\",\"story\":\"前台说，慢半拍也能把话说准。\",\"effectText\":\"声+6 专+4\",\"cost\":4,\"color\":\"green\",\"effects\":{\"voiceWarmth\":6,\"professionalism\":4}}]}"
  });

  try {
    const result = await requestAiJson<{ potions?: Partial<MagicPotion>[] }>(system, user, 2200, 3000);
    const potions = (result.potions || [])
      .map((item, index) => normalizeMagicPotion(item, fallback[index] || fallback[0], index))
      .filter(Boolean) as MagicPotion[];
    return potions.length >= 3 ? potions.slice(0, 4) : fallback;
  } catch (error) {
    console.warn("AI 药水生成失败，使用 mock。", error);
    return fallback;
  }
}

export async function generateOutfitAdvice(request: OutfitRequest): Promise<OutfitResult> {
  const exactName = cleanOutfitName(request.prompt);
  return attachOutfitImage(forceExactPromptOutfit(fallbackOutfit(request.prompt), exactName, request.prompt), request.prompt);
}

function shuffledPrepProblems(level: LevelContent = mockLevel): WolfPrepProblem[] {
  const pool: WolfPrepProblem[] = level.id === "witch-pharmacy" ? [
    { id: "poison_story", text: "传闻说她会下毒", focus: "evidence", scienceTag: "配方公开" },
    { id: "black_pot", text: "药锅看起来像咒语", focus: "appearance", scienceTag: "药锅说明" },
    { id: "shy_voice", text: "她不敢主动问诊", focus: "voice", scienceTag: "轻声问诊" },
    { id: "cat_fear", text: "黑猫让孩子紧张", focus: "comfort", scienceTag: "陪诊黑猫" },
    { id: "hard_names", text: "药名太难读懂", focus: "efficiency", scienceTag: "用药步骤" },
    { id: "old_book", text: "旧药草书像魔法书", focus: "evidence", scienceTag: "药草记录" }
  ] : [
    { id: "fang", text: "獠牙会吓到小朋友", focus: "appearance", scienceTag: "獠牙科普" },
    { id: "low_voice", text: "低音总被当成威胁", focus: "voice", scienceTag: "低音说明" },
    { id: "old_story", text: "旧童话说狼不可信", focus: "evidence", scienceTag: "旧事澄清" },
    { id: "rush", text: "大家担心他反应慢", focus: "efficiency", scienceTag: "流程训练" },
    { id: "kids", text: "孩子一听狼就紧张", focus: "comfort", scienceTag: "安抚练习" },
    { id: "claws", text: "爪子看起来太锋利", focus: "appearance", scienceTag: "爪子护理" }
  ];
  return [...pool].sort(() => Math.random() - 0.5).slice(0, 4);
}

function shuffledMagicPotions(level: LevelContent = mockLevel): MagicPotion[] {
  const pool: MagicPotion[] = level.id === "witch-pharmacy" ? [
    {
      id: "potion-herb-smile",
      name: "问候莓露",
      story: "黑猫蹭蹭她，提醒她先抬头问好。",
      effectText: "外+7 声+5",
      cost: 4,
      color: "pink",
      effects: { appearanceAffinity: 7, voiceWarmth: 5 }
    },
    {
      id: "potion-label",
      name: "标签清汤",
      story: "每味药贴上标签，心里就不乱。",
      effectText: "专+10",
      cost: 5,
      color: "blue",
      effects: { professionalism: 10 }
    },
    {
      id: "potion-sun-window",
      name: "窗边日光",
      story: "她把药柜挪到窗边，药瓶亮起来。",
      effectText: "外+9",
      cost: 5,
      color: "gold",
      effects: { appearanceAffinity: 9 }
    },
    {
      id: "potion-soft-question",
      name: "轻声问诊",
      story: "她先问哪里不舒服，再打开药草书。",
      effectText: "声+8 专+4",
      cost: 5,
      color: "green",
      effects: { voiceWarmth: 8, professionalism: 4 }
    },
    {
      id: "potion-brave-coat",
      name: "白衣勇气",
      story: "白大褂口袋里放着一张复诊卡。",
      effectText: "外+4 专+7",
      cost: 4,
      color: "purple",
      effects: { appearanceAffinity: 4, professionalism: 7 }
    }
  ] : [
    {
      id: "potion-tea-courage",
      name: "茶香勇气",
      story: "柴犬说，慢半拍也能把话说准。",
      effectText: "声+6 专+4",
      cost: 4,
      color: "green",
      effects: { voiceWarmth: 6, professionalism: 4 }
    },
    {
      id: "potion-window-light",
      name: "窗边暖光",
      story: "窗边的灯提醒他，先抬头微笑。",
      effectText: "外+8",
      cost: 4,
      color: "gold",
      effects: { appearanceAffinity: 8 }
    },
    {
      id: "potion-notebook",
      name: "旧便签汤",
      story: "他把每个需求写在旧便签上。",
      effectText: "专+9",
      cost: 5,
      color: "blue",
      effects: { professionalism: 9 }
    },
    {
      id: "potion-lullaby",
      name: "轻声薄荷",
      story: "薄荷味让他的低音放轻一点。",
      effectText: "声+10",
      cost: 5,
      color: "pink",
      effects: { voiceWarmth: 10 }
    },
    {
      id: "potion-tailor",
      name: "整领结水",
      story: "领口整齐，别人更愿意靠近。",
      effectText: "外+5 专+5",
      cost: 5,
      color: "purple",
      effects: { appearanceAffinity: 5, professionalism: 5 }
    },
    {
      id: "potion-story",
      name: "故事翻页",
      story: "他学会把旧故事翻到下一页。",
      effectText: "外+4 声+4",
      cost: 3,
      color: "green",
      effects: { appearanceAffinity: 4, voiceWarmth: 4 }
    }
  ];
  return [...pool]
    .sort(() => Math.random() - 0.5)
    .slice(0, 4)
    .map((item, index) => ({ ...item, id: `${item.id}-${Date.now()}-${index}` }));
}

function mergeLevelContent(base: LevelContent, aiLevel: Partial<LevelContent>): LevelContent {
  return {
    ...base,
    openingLines: validShortArray(aiLevel.openingLines, 3) || base.openingLines,
    visitors: base.visitors.map((visitor) => {
      const aiVisitor = aiLevel.visitors?.find((item) => item.id === visitor.id);
      return {
        ...visitor,
        line: shortText(aiVisitor?.line, visitor.line, 18),
        fact: shortText(aiVisitor?.fact, visitor.fact, 18),
        initialBias: clampNumber(aiVisitor?.initialBias, visitor.initialBias),
        initialLike: clampNumber(aiVisitor?.initialLike, visitor.initialLike)
      };
    })
  };
}

function normalizeSettlement(value: Partial<SettlementEvaluation>): SettlementEvaluation {
  return {
    recruiter: shortText(value.recruiter, fallbackSettlement.recruiter, 18),
    wolf: shortText(value.wolf, fallbackSettlement.wolf, 18),
    advisor: shortText(value.advisor, fallbackSettlement.advisor || "", 18),
    decision: shortText(value.decision, fallbackSettlement.decision || "保留试岗机会。", 18),
    roundtable: normalizeRoundtable(value.roundtable, fallbackSettlement.roundtable || [])
  };
}

function normalizeFairyTaleEpilogue(value: Partial<FairyTaleEpilogue>, fallback: FairyTaleEpilogue): FairyTaleEpilogue {
  const pages = Array.isArray(value.pages)
    ? value.pages
        .map((page) => paragraphText(page, "", 180))
        .filter(Boolean)
        .slice(0, 6)
    : [];
  const finalPages = pages.length >= 4 ? pages : fallback.pages;
  const bubbles = Array.isArray(value.bubbles)
    ? value.bubbles
        .map((line) => shortText(line, "", 18))
        .filter(Boolean)
        .slice(0, finalPages.length)
    : [];

  return {
    title: shortText(value.title, fallback.title, 14),
    subtitle: shortText(value.subtitle, fallback.subtitle, 24),
    headline: shortText(value.headline, fallback.headline, 20),
    pages: finalPages,
    bubbles: bubbles.length ? bubbles : fallback.bubbles,
    lesson: paragraphText(value.lesson, fallback.lesson, 48),
    closingLine: shortText(value.closingLine, fallback.closingLine, 22)
  };
}

function normalizePhoneOptions(value: Partial<FollowUpOption>[] | undefined, fallback: FollowUpOption[]) {
  const tones: FollowUpOption["tone"][] = ["comfort", "ask", "fact", "gift"];
  const used = new Set<string>();
  const options = Array.isArray(value)
    ? value
        .map((item, index) => ({
          id: shortText(item.id, fallback[index]?.id || `option-${index}`, 14),
          text: shortText(item.text, fallback[index]?.text || "", 24),
          tone: tones.includes(item.tone as FollowUpOption["tone"]) ? item.tone as FollowUpOption["tone"] : fallback[index]?.tone || tones[index % tones.length]
        }))
        .filter((item) => item.text)
        .filter((item) => {
          const key = item.text.replace(/[，。！？,.!?]/g, "");
          if (used.has(key)) return false;
          used.add(key);
          return true;
        })
        .slice(0, 4)
    : [];
  return options.length === 4 ? options : fallback;
}

function normalizePhoneReply(value: Partial<PhoneReplyResult>, fallback: PhoneReplyResult): PhoneReplyResult {
  return {
    reply: paragraphText(value.reply, fallback.reply, 42),
    trustDelta: Math.max(-2, Math.min(8, Math.round(Number(value.trustDelta ?? fallback.trustDelta)))),
    biasDelta: Math.max(-8, Math.min(3, Math.round(Number(value.biasDelta ?? fallback.biasDelta)))),
    clue: value.clue ? shortText(value.clue, fallback.clue || "", 24) : fallback.clue
  };
}

function normalizeWeekEventScene(value: Partial<WeekEventScene>, fallback: WeekEventScene, request: WeekEventRequest): WeekEventScene {
  const invitedById = new Map(request.invited.map((item) => [item.id, item]));
  const lines = Array.isArray(value.lines)
    ? value.lines
        .map((line, index) => {
          const id = typeof line.speakerId === "string" && invitedById.has(line.speakerId) ? line.speakerId : request.invited[index % request.invited.length]?.id;
          const invited = id ? invitedById.get(id) : undefined;
          return {
            speakerId: id || fallback.lines[index % fallback.lines.length]?.speakerId || request.hostId,
            speaker: shortText(line.speaker, invited?.shortName || fallback.lines[index % fallback.lines.length]?.speaker || request.hostName, 8),
            className: shortText(line.className, invited?.className || fallback.lines[index % fallback.lines.length]?.className || "rabbit", 24),
            line: shortText(line.line, fallback.lines[index % fallback.lines.length]?.line || "我想再观察一下。", 30)
          };
        })
        .filter((line) => line.line)
        .slice(0, 6)
    : [];
  const impacts = Array.isArray(value.impacts)
    ? value.impacts
        .map((impact, index) => {
          const visitorId =
            typeof impact.visitorId === "string" && invitedById.has(impact.visitorId)
              ? impact.visitorId
              : fallback.impacts[index % fallback.impacts.length]?.visitorId;
          return {
            visitorId: visitorId || request.invited[index % request.invited.length]?.id || request.hostId,
            trustDelta: clampDelta(impact.trustDelta, fallback.impacts[index % fallback.impacts.length]?.trustDelta || 2, -3, 8),
            biasDelta: clampDelta(impact.biasDelta, fallback.impacts[index % fallback.impacts.length]?.biasDelta || -1, -8, 4)
          };
        })
        .slice(0, 6)
    : [];

  return {
    title: shortText(value.title, fallback.title, 14),
    setup: shortText(value.setup, fallback.setup, 42),
    hostLine: shortText(value.hostLine, fallback.hostLine, 28),
    lines: lines.length >= 3 ? lines : fallback.lines,
    impacts: impacts.length ? impacts : fallback.impacts
  };
}

function normalizeAgentTrialDirectorPacket(
  value: Partial<AgentTrialDirectorPacket>,
  fallback: AgentTrialDirectorPacket,
  request: AgentTrialDirectorRequest
): AgentTrialDirectorPacket {
  const validResponse = (item: unknown, fallbackResponse: "empathy" | "fact" | "action") =>
    item === "empathy" || item === "fact" || item === "action" ? item : fallbackResponse;
  const visitorIds = new Set(request.visitors.map((visitor) => visitor.id));
  const briefs = Array.isArray(value.briefs)
    ? value.briefs
        .filter((brief) => typeof brief.visitorId === "string" && visitorIds.has(brief.visitorId))
        .map((brief, index) => {
          const fallbackBrief = fallback.briefs[index] || fallback.briefs[0];
          return {
            visitorId: brief.visitorId,
            belief: shortText(brief.belief, fallbackBrief?.belief || "还在观察。", 22),
            hiddenNeed: shortText(brief.hiddenNeed, fallbackBrief?.hiddenNeed || "需要被听完。", 22),
            suggestedResponse: validResponse(brief.suggestedResponse, fallbackBrief?.suggestedResponse || "empathy"),
            line: shortText(brief.line, fallbackBrief?.line || "我想再听一句。", 22)
          };
        })
    : [];
  const optionTargets = ["empathy", "fact", "action", "gift"] as const;
  const nightOptions = Array.isArray(value.nightOptions)
    ? value.nightOptions
        .map((option, index) => {
          const fallbackOption = fallback.nightOptions[index] || fallback.nightOptions[0];
          const target = optionTargets.includes(option.targetResponse as (typeof optionTargets)[number])
            ? option.targetResponse as (typeof optionTargets)[number]
            : fallbackOption?.targetResponse || optionTargets[index % optionTargets.length];
          return {
            id: shortText(option.id, fallbackOption?.id || `night-${index}`, 16),
            text: shortText(option.text, fallbackOption?.text || "先听完今天的事", 18),
            targetResponse: target
          };
        })
        .filter((option) => option.text)
        .slice(0, 4)
    : [];
  const broadcastLines = Array.isArray(value.broadcastLines)
    ? value.broadcastLines.map((line) => shortText(line, "", 24)).filter(Boolean).slice(0, 5)
    : [];
  return {
    briefs: briefs.length ? mergeBriefs(request, briefs, fallback.briefs) : fallback.briefs,
    nightOptions: nightOptions.length >= 3 ? nightOptions : fallback.nightOptions,
    broadcastLines: broadcastLines.length ? broadcastLines : fallback.broadcastLines,
    eventLine: shortText(value.eventLine, fallback.eventLine || "", 28) || undefined,
    directorNote: shortText(value.directorNote, fallback.directorNote, 26)
  };
}

function fallbackByStars(result: ResultSummary, level: LevelContent = mockLevel): SettlementEvaluation {
  const protagonist = level.protagonist.name;
  if (result.stars >= 3) {
    return {
      recruiter: "正式录用，表现很稳。",
      wolf: "他们听我说完了。",
      advisor: "保持温和节奏。",
      decision: `正式录用${protagonist}。`.slice(0, 18),
      roundtable: fallbackRoundtable(result, level)
    };
  }
  if (result.stars === 2) {
    return {
      recruiter: "能胜任，还要复训。",
      wolf: "我还可以更稳。",
      advisor: "多看客户图标。",
      decision: "通过，安排复训。",
      roundtable: fallbackRoundtable(result, level)
    };
  }
  if (result.stars === 1) {
    return {
      recruiter: "机会保留，再练一次。",
      wolf: "我不会放弃。",
      advisor: "先降偏见。",
      decision: "保留面试机会。",
      roundtable: fallbackRoundtable(result, level)
    };
  }
  return { ...fallbackSettlement, roundtable: fallbackRoundtable(result, level) };
}

function fallbackFairyTaleEpilogue(result: ResultSummary, level: LevelContent = mockLevel): FairyTaleEpilogue {
  const visitors = uniqueServedNames(result).slice(0, 4);
  const first = visitors[0] || level.visitors[0]?.shortName || "兔妈妈";
  const second = visitors[1] || level.visitors[1]?.shortName || "小鹿";
  const third = visitors[2] || level.visitors[2]?.shortName || "松鼠";
  const high = result.stars >= 2;
  const best = result.bestCardName && result.bestCardName !== "无" ? result.bestCardName : "一张认真写好的公告";
  if (level.id === "witch-pharmacy") {
    return {
      title: high ? "药草书开门" : "药房还在练习",
      subtitle: high ? "一则把巫婆重新看见的森林故事" : "森林把药方夹好，等下次重写",
      headline: high ? "大家愿意先问诊" : "药房还要更稳",
      pages: high
        ? [
            `森林药房开门的那天，${first}带着病症和旧童话里的担心来到队伍。传闻把“巫婆”两个字说得很尖，好像药锅里只能煮出坏事，可她手里拿着的只是药草书和干净量匙。`,
            `路边的${best}让几位小动物停下来读了一会儿。说明没有替巫婆奶奶辩解，只把事实写清：药剂师要记录症状、说明用量，也要告诉患者什么时候该休息。`,
            `${second}排到问诊台时，仍然小心地望着白大褂。巫婆奶奶先问症状，再把药草名字慢慢念出来。那一刻，小动物听见的不是咒语，而是一句认真确认身体感受的问候。`,
            `${third}后来把这件事讲给后面的队伍听。它没有说“从此大家都不怕巫婆”，只说：“今天我看见她把每一味药都写在纸上，也问了我哪里不舒服。”`,
            `森林没有把旧童话撕掉。孩子们仍会读到会下毒的巫婆，但在那一页旁边，多了一张新的药房便签：遇到害怕的名字时，先看事实，再听本人怎么做。`
          ]
        : [
            `森林药房试岗的早晨，${first}带着病症也带着害怕来到柜台。旧童话把巫婆写得太暗，所以即使她穿上白大褂，大家还是先看见尖帽子，而不是看见她的药草笔记。`,
            `巫婆奶奶想把每个症状都问清楚，可队伍来得很快，有些回答漏在了药柜边。${second}没有完全放心，但也没有把门关死，只把“还需要复训”写进评价单。`,
            `${third}在队伍里提醒大家：一次不够稳的问诊，不等于一个人永远不能照顾别人。旧故事会影响第一眼，新的事实也需要一格一格地被看见。`,
            `柴犬前台把这一天夹进档案册。它没有写“失败”，而是写：“下一次，先问症状，再给建议；先分清童话和药方，再决定要不要相信。”`,
            `森林把这页暂时合上。药草书里还留着空白，等巫婆奶奶带着更多练习回来，也等小动物们练习把旧印象放轻一点。`
          ],
      bubbles: high
        ? ["请先说症状。", "药方写清楚了。", "原来不是咒语。", "我们再听一次。"]
        : ["我还会练习。", "药方漏了一点。", "下次慢慢问。", "旧传闻先放轻。"],
      lesson: "传闻、症状和用药事实，要分开判断。",
      closingLine: high ? "药草书轻轻合上。" : "药方还等下一页。"
    };
  }

  return {
    title: high ? "狼接起电话" : "没接完的电话",
    subtitle: high ? "一则被重新写下的森林故事" : "森林把这页折起来，等下次重写",
    headline: high ? "大家多听了一分钟" : "热线还要再练习",
    pages: high
      ? [
          `森林热线试岗的早晨，${first}带着旧童话里的担心走进队伍。她并不是故意不公平，只是那些讲了很多年的故事，早就把“大灰狼”三个字写得太响。`,
          `路边的${best}让几位小动物停下来读了一会儿。公告没有替大灰狼辩解，只把事实放在桌上：低音不等于凶，獠牙也不是一个人的全部。`,
          `${second}排到柜台时，仍然小心地望着电话线。大灰狼先复述需求，再慢慢给出下一步。那一刻，小鹿听见的不是童话里的吼声，而是一句认真接住问题的回答。`,
          `${third}后来把这件事讲给后面的队伍听。它没有说“从此大家都不害怕”，只说：“今天我看见他努力把每一句话听完。”这句话比传闻轻，却比传闻更具体。`,
          `森林没有把旧故事撕掉。孩子们仍会读到从前的童话，但在那一页旁边，多了一张新的便签：判断一个人以前，先问问今天发生了什么。`
        ]
      : [
          `森林热线试岗的早晨，${first}带着很多担心来到事务所。她听过太多关于狼的故事，所以即使大灰狼穿上工作服，她还是先看见獠牙，而不是看见他的努力。`,
          `大灰狼想把每一句需求都接住，可有些电话来得太快，有些字母漏在了桌边。${second}没有立刻相信他，但也没有把门关死，只把“还需要练习”写在评价单上。`,
          `${third}在队伍里提醒大家：一次不够稳的试岗，不等于一个人永远不能改变。旧故事会影响第一眼，但新的事实也需要时间才能被看见。`,
          `柴犬前台把这一天夹进档案册。它没有写“失败”，而是写：“下一次，先听完，再回答；先分清传闻和事实，再决定要不要相信。”`,
          `森林把这一页暂时合上。书页之间还留着空白，等大灰狼带着更多练习回来，也等小动物们练习把旧印象放轻一点。`
        ],
    bubbles: high
      ? ["先听我说完。", "低音也能温柔。", "这次有证据。", "故事可以改写。"]
      : ["我还会回来。", "有些话漏掉了。", "别急着定论。", "下一页再练。"],
    lesson: "传闻、事实和本人经历，要分开判断。",
    closingLine: high ? "新故事合上了。" : "下一页还空着。"
  };
}

function uniqueServedNames(result: ResultSummary) {
  const names = result.served
    .map((visitor) => visitor.shortName || visitor.name)
    .filter(Boolean);
  return [...new Set(names)];
}

function buildFairyTaleIllustrationPrompt(
  epilogue: FairyTaleEpilogue,
  pageText: string,
  index: number,
  result: ResultSummary,
  level: LevelContent = mockLevel
) {
  const animals = uniqueServedNames(result).slice(0, 5).join("、") || "兔妈妈、小鹿、松鼠";
  const scene = illustrationCaption(index, result);
  const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return [
    "为中文教育像素游戏《反派再就业事务所》生成一张童话书内页插图。",
    `故事标题：${epilogue.title}`,
    `插图场景：${scene}`,
    `本页文字：${pageText}`,
    `本局出现的小动物：${animals}`,
    `本局星级：${result.stars} / 3，平均分：${result.averageScore}`,
    "画面要像温柔的教育童话绘本，不恐怖，不血腥，不压迫。",
    "低像素 chibi，16-bit indie pixel art，清晰深色轮廓，柔和森林办公室色彩，小尺寸可读。",
    level.id === "witch-pharmacy"
      ? "可以画森林巫婆奶奶、黑猫、柴犬前台、药房问诊台、药草公告、患者小动物、打开的故事书。"
      : "可以画大灰狼、柴犬前台、热线柜台、公告栏、来访小动物、打开的故事书。",
    "不要画任何文字、不要水印、不要 UI 按钮，构图适合横向故事书插图。",
    `变化种子：${seed}`
  ].join("\n");
}

function illustrationCaption(index: number, result: ResultSummary) {
  const names = uniqueServedNames(result);
  const first = names[0] || "兔妈妈";
  const second = names[1] || "小鹿";
  if (index === 0) return `${first}带着旧童话来到事务所`;
  if (index === 1) return "大灰狼在热线柜台认真接听";
  if (index === 2) return `${second}和队伍在公告栏前重新思考`;
  return "森林合上旧书，旁边写下新故事";
}

function fallbackBubble(context: string) {
  if (context.includes("白大褂")) return "我会认真问诊。";
  if (context.includes("安神") || context.includes("草茶")) return "先稳住手。";
  if (context.includes("药") || context.includes("问诊")) return "我先问清症状。";
  if (context.includes("茶")) return "我可以慢慢说。";
  if (context.includes("耳机")) return "听起来更专业。";
  if (context.includes("围巾")) return "我感觉更柔和。";
  if (context.includes("徽章")) return "证明摆出来了。";
  if (context.includes("领结")) return "我会礼貌开场。";
  if (context.includes("速记")) return "重点我记下了。";
  if (context.includes("眼镜") || context.includes("墨镜") || context.includes("太阳镜")) return "没那么吓人吧？";
  if (context.includes("温声")) return "我把声音放轻。";
  if (context.includes("溶解")) return "误会少一点了。";
  return "他们会愿意听完。";
}

function fallbackVisitorReaction(request: VisitorReactionRequest): VisitorReactionResult {
  if (request.cardMessage && request.cardKind) {
    const matched = request.isMatched;
    const focus = request.focus;
    return {
      line: matched ? "这句有点有用。" : "我先记下来。",
      reason: request.cardReason || "信息让想法松动。",
      biasDelta: matched ? -8 : -4,
      likeDelta: matched ? 5 : 2,
      nextFocus: focus === "appearance" && request.cardKind !== "bulletin" ? "comfort" : focus,
      needLine: matched ? fallbackNeedLine(focus) : undefined
    };
  }
  if (
    request.cardId === "bulletin_board" &&
    (request.visitorFact.includes("狼故事") || request.visitorName.includes("兔"))
  ) {
    return {
      line: "原来也有误会。",
      reason: "公告栏科普狼训练。",
      biasDelta: -9,
      likeDelta: 2
    };
  }
  if (request.cardId === "bulletin_board") {
    return {
      line: "这个说明清楚。",
      reason: "证据让疑虑变少。",
      biasDelta: request.isMatched ? -8 : -5,
      likeDelta: request.isMatched ? 3 : 1
    };
  }
  if (request.cardId === "early_sms") {
    return {
      line: "先通知就安心。",
      reason: "提前说明降低焦虑。",
      biasDelta: request.isMatched ? -4 : -2,
      likeDelta: request.isMatched ? 5 : 3
    };
  }
  if (request.cardId === "gift_basket") {
    return {
      line: "心意我收到了。",
      reason: "小礼物缓和第一印象。",
      biasDelta: request.isMatched ? -5 : -2,
      likeDelta: request.isMatched ? 6 : 4
    };
  }
  return {
    line: "我再看看。",
    reason: "想法轻微松动。",
    biasDelta: -2,
    likeDelta: 1
  };
}

function fallbackNpcServiceReply(request: NpcServiceReplyRequest): NpcServiceReplyResult {
  const slow = request.timeUsed > 6.4;
  const shaky = request.accuracy < 0.58 || request.misses >= 3;
  const excellent = request.accuracy >= 0.86 && !slow;
  const coupleSecret = request.relationshipHint?.includes("纪念日") || request.relationshipHint?.includes("惊喜");

  if (excellent && coupleSecret) {
    return {
      line: "那我偷偷告诉你。",
      reason: "回应稳，愿意信任。",
      biasDelta: -5,
      likeDelta: 6,
      nextLine: request.nextStoryLine ? secretNextLine(request.nextStoryLine, true) : undefined
    };
  }
  if (shaky && coupleSecret) {
    return {
      line: "这事先别外传。",
      reason: "错太多，不敢全说。",
      biasDelta: 4,
      likeDelta: -3,
      nextLine: request.nextStoryLine ? secretNextLine(request.nextStoryLine, false) : undefined
    };
  }
  if (excellent) {
    return {
      line: "你接得很稳。",
      reason: "回应快又准确。",
      biasDelta: -5,
      likeDelta: 6,
      nextLine: request.nextStoryLine
    };
  }
  if (shaky) {
    return {
      line: "你刚刚漏听了。",
      reason: "失误影响信任。",
      biasDelta: 4,
      likeDelta: -3,
      nextLine: request.nextStoryLine ? `我再说一遍：${request.nextStoryLine}`.slice(0, 20) : undefined
    };
  }
  if (slow) {
    return {
      line: "我有点等急了。",
      reason: "等待让耐心下降。",
      biasDelta: 2,
      likeDelta: -1,
      nextLine: request.nextStoryLine
    };
  }
  return {
    line: "好，我继续说。",
    reason: "表现基本稳定。",
    biasDelta: -2,
    likeDelta: 3,
    nextLine: request.nextStoryLine
  };
}

function fallbackForestRumor(request: ForestRumorRequest): ForestRumorResult {
  if (request.score >= 78) {
    return {
      line: `${request.visitorShortName}说他接得稳。`.slice(0, 20),
      tone: "support",
      biasDelta: -5,
      likeDelta: 5,
      focus: request.focus
    };
  }
  if (request.score < 48) {
    return {
      line: `${request.visitorShortName}说还要练。`.slice(0, 20),
      tone: "doubt",
      biasDelta: 4,
      likeDelta: -2,
      focus: request.focus
    };
  }
  return {
    line: `${request.visitorShortName}说可以再听听。`.slice(0, 20),
    tone: "neutral",
    biasDelta: -1,
    likeDelta: 1,
    focus: request.focus
  };
}

function fallbackPhoneOptions(request: PhoneReplyRequest): FollowUpOption[] {
  const pharmacy = request.levelId === "witch-pharmacy";
  const caseLine = request.caseSummary || request.visitorLine;
  const turn = Math.max(0, Math.floor(request.history.length / 2));
  const secret = shortText(request.visitorSecret || "那件小事", "那件小事", 8);
  const relationship = request.relationshipHints?.[turn % Math.max(1, request.relationshipHints.length)] || "";
  const optionSets: FollowUpOption[][] = [
    [
      {
        id: "comfort",
        text: pharmacy ? "我会先听你说症状。" : "我会先听你说完。",
        tone: "comfort"
      },
      {
        id: "ask",
        text: `能再说说${shortText(caseLine, "那件事", 8)}吗？`,
        tone: "ask"
      },
      {
        id: "fact",
        text: pharmacy ? "药方会写清用量。" : "我把事实单独记下。",
        tone: "fact"
      },
      {
        id: "gift",
        text: request.eventTitle ? "我想带份合适礼物。" : "我想送你一点心意。",
        tone: "gift"
      }
    ],
    [
      {
        id: "comfort-2",
        text: pharmacy ? "不舒服的地方慢慢说。" : "你不用急着相信我。",
        tone: "comfort"
      },
      {
        id: "ask-2",
        text: `你说的${secret}方便讲吗？`,
        tone: "ask"
      },
      {
        id: "fact-2",
        text: pharmacy ? "我会把记录给你看。" : "我会把流程念清楚。",
        tone: "fact"
      },
      {
        id: "gift-2",
        text: relationship ? `${relationship}会喜欢什么？` : "你喜欢什么小礼物？",
        tone: "gift"
      }
    ],
    [
      {
        id: "comfort-3",
        text: "害怕也可以先停下。",
        tone: "comfort"
      },
      {
        id: "ask-3",
        text: request.eventTitle ? "派对上你担心什么？" : "后来这件事怎样了？",
        tone: "ask"
      },
      {
        id: "fact-3",
        text: pharmacy ? "我不会乱开药。" : "我不会替你下结论。",
        tone: "fact"
      },
      {
        id: "gift-3",
        text: request.eventClue ? "我会照着线索准备。" : "我想选你真正需要的。",
        tone: "gift"
      }
    ]
  ];
  return optionSets[turn % optionSets.length];
}

function fallbackPhoneReply(request: PhoneReplyRequest): PhoneReplyResult {
  const turn = Math.max(0, Math.floor(request.history.length / 2));
  const giftMatched = request.giftTags?.some((tag) =>
    [request.focus, "comfort", "evidence", "herb", "sleep", "sweet", "party"].includes(tag)
  );
  if (request.giftName) {
    const lines = giftMatched
      ? [`${request.giftName}正好用得上，我有点惊喜。`, "你记得我的需要，这比礼物还重要。", "我会收下。下次也许能多信你一点。"]
      : [`谢谢，我会收好${request.giftName}。`, "这个我没想到，但心意我看见了。", "先放在这里吧，我还想观察一下。"];
    return {
      reply: lines[turn % lines.length],
      trustDelta: giftMatched ? 6 : 3,
      biasDelta: giftMatched ? -5 : -2,
      clue: request.relationshipHints?.[0] ? `我也认识${request.relationshipHints[0]}。` : undefined
    };
  }
  if (request.selectedText?.includes("药方") || request.selectedText?.includes("记录")) {
    return {
      reply: request.levelId === "witch-pharmacy" ? "写清用量的话，我会敢试一点点。" : "你愿意写清楚，我就能少猜一点。",
      trustDelta: 4,
      biasDelta: -4,
      clue: turn > 1 ? request.eventClue : undefined
    };
  }
  if (request.selectedText?.includes("事实") || request.selectedText?.includes("流程")) {
    return {
      reply: "把事实和传闻分开，这句我听进去了。",
      trustDelta: 4,
      biasDelta: -4,
      clue: request.relationshipHints?.[0] ? `${request.relationshipHints[0]}也在意这个。` : undefined
    };
  }
  if (request.selectedText?.includes("秘密") || request.selectedText?.includes("方便讲")) {
    return {
      reply: request.visitorSecret ? `我先告诉你一点：${shortText(request.visitorSecret, "", 18)}` : "我还没准备好全说，但可以讲一点。",
      trustDelta: 5,
      biasDelta: -3,
      clue: request.visitorSecret
    };
  }
  if (request.selectedText?.includes("说") || request.selectedText?.includes("听")) {
    return {
      reply: turn % 2 ? "你没有催我，这点让我放松了一些。" : "那我慢慢讲，你不要急着替我下结论。",
      trustDelta: 5,
      biasDelta: -3,
      clue: turn > 0 && request.visitorSecret ? "我还有一件小秘密。" : undefined
    };
  }
  return {
    reply: turn % 2 ? "我看到了。你这次回得比刚才具体。" : "我看到了。先这样回你，之后再说。",
    trustDelta: 2,
    biasDelta: -1
  };
}

function fallbackWeekEventScene(request: WeekEventRequest): WeekEventScene {
  const invited = request.invited.length
    ? request.invited
    : [{ id: request.hostId, shortName: request.hostName, name: request.hostName, className: "rabbit", bias: 50, trust: 40 }];
  const sorted = [...invited].sort((a, b) => b.trust - a.trust || a.bias - b.bias);
  const supporter = sorted[0];
  const doubter = [...invited].sort((a, b) => b.bias - a.bias)[0] || supporter;
  const helper = sorted[1] || supporter;
  return {
    title: shortText(request.eventTitle, request.levelId === "witch-pharmacy" ? "月光复诊夜" : "森林小派对", 14),
    setup:
      request.levelId === "witch-pharmacy"
        ? "药房门口亮着小灯，大家带着复诊单慢慢坐下。"
        : "事务所门口挂起纸灯，来过的小动物围成一小圈。",
    hostLine: `${request.hostName}说：先听听今天的变化吧。`.slice(0, 28),
    lines: [
      {
        speakerId: supporter.id,
        speaker: supporter.shortName,
        className: supporter.className,
        line: supporter.trust >= 55 ? "我愿意把朋友介绍来。" : "我比第一天没那么怕了。"
      },
      {
        speakerId: doubter.id,
        speaker: doubter.shortName,
        className: doubter.className,
        line: doubter.bias >= 55 ? "我还会观察，但会先听完。" : "旧传闻好像不全是真的。"
      },
      {
        speakerId: helper.id,
        speaker: helper.shortName,
        className: helper.className,
        line: "如果明天还这样，我可以帮他说一句。"
      },
      {
        speakerId: request.hostId,
        speaker: request.hostName,
        className: supporter.className,
        line: request.eventClue || "礼物和回信，我都看见了。"
      }
    ],
    impacts: invited.slice(0, 5).map((visitor) => ({
      visitorId: visitor.id,
      trustDelta: visitor.trust >= 55 ? 5 : 3,
      biasDelta: visitor.bias >= 60 ? -4 : -2
    }))
  };
}

function fallbackAgentTrialDirectorPacket(request: AgentTrialDirectorRequest): AgentTrialDirectorPacket {
  const briefs = request.visitors.map((visitor) => {
    const suggestedResponse = directorResponseForFocus(visitor.focus);
    const improving = visitor.trust > 55 || visitor.bias < 45;
    return {
      visitorId: visitor.id,
      belief: improving ? "今天可以先听完。" : `${visitor.shortName}还在防备。`,
      hiddenNeed: visitor.caseSummary ? shortText(visitor.caseSummary, "需要被听见。", 22) : hiddenNeedForFocus(visitor.focus),
      suggestedResponse,
      line: improving ? "我愿意再靠近一点。" : lineForFocus(visitor.focus)
    };
  });
  const best = [...request.visitors].sort((a, b) => b.trust - a.trust)[0];
  const worried = [...request.visitors].sort((a, b) => b.bias - a.bias)[0];
  return {
    briefs,
    nightOptions: [
      { id: "listen", text: "先问今天哪里难", targetResponse: "empathy" },
      { id: "fact", text: "把事实和传闻分开", targetResponse: "fact" },
      { id: "plan", text: "约好明天怎么做", targetResponse: "action" },
      { id: "gift", text: "送一件对口小礼物", targetResponse: "gift" }
    ],
    broadcastLines: [
      best ? `${best.shortName}说愿意再观察。` : "森林里传来新的讨论。",
      worried ? `${worried.shortName}还没有完全放心。` : "大家开始交换今天的事。",
      request.day >= 3 ? "旧传闻开始松动。" : "第一印象还很重。"
    ],
    eventLine: request.eventNight && best ? `${best.shortName}愿意介绍一个朋友来。` : undefined,
    directorNote: request.day === 1 ? "今天先降低警戒。" : "夜晚跟进会影响明天。"
  };
}

function directorResponseForFocus(focus: FocusKey): "empathy" | "fact" | "action" {
  if (focus === "evidence" || focus === "voice") return "fact";
  if (focus === "efficiency") return "action";
  return "empathy";
}

function hiddenNeedForFocus(focus: FocusKey) {
  if (focus === "appearance") return "想确认不会被吓到。";
  if (focus === "voice") return "想听见温和说明。";
  if (focus === "efficiency") return "想马上知道下一步。";
  if (focus === "evidence") return "想看到可靠依据。";
  return "想先被安抚。";
}

function lineForFocus(focus: FocusKey) {
  if (focus === "appearance") return "我还是有点怕。";
  if (focus === "voice") return "能轻一点说吗？";
  if (focus === "efficiency") return "请快说重点。";
  if (focus === "evidence") return "我想看证据。";
  return "我想先缓一缓。";
}

function mergeBriefs(
  request: AgentTrialDirectorRequest,
  briefs: AgentTrialDirectorPacket["briefs"],
  fallback: AgentTrialDirectorPacket["briefs"]
) {
  return request.visitors.map((visitor) => {
    const brief = briefs.find((item) => item.visitorId === visitor.id);
    return brief || fallback.find((item) => item.visitorId === visitor.id) || fallbackAgentTrialDirectorPacket({ ...request, visitors: [visitor] }).briefs[0];
  });
}

function secretNextLine(line: string, trusted: boolean) {
  if (!trusted) return "我先说安全的部分。";
  if (line.includes("保密") || line.includes("发现")) return line;
  return `请先保密：${line}`.slice(0, 20);
}

function fallbackPreparedInfo(request: PreparedInfoRequest): PreparedInfoResult {
  const focusNames = {
    appearance: "外表",
    voice: "声音",
    efficiency: "效率",
    evidence: "证据",
    comfort: "安抚"
  };
  const kindNames = {
    bulletin: "公告栏",
    flyer: "传单",
    sms: "短信"
  };
  const message = preparedInfoMessage(request);
  const targetFocus = request.targetFocus;
  return {
    name: `${kindNames[request.kind]}`,
    message,
    reason: `${focusNames[targetFocus]}疑虑被回应。`.slice(0, 18),
    effectText: targetFocus === "evidence" ? "偏见-12" : "好感+8",
    targetFocus
  };
}

function fallbackOutfit(prompt: string): OutfitResult {
  const name = cleanOutfitName(prompt);
  const placement = inferOutfitPlacement(prompt);

  return {
    name,
    reason: "按你的搭配试试。",
    effectText: "外+5 专+3",
    appearanceAffinity: 5,
    voiceWarmth: 0,
    professionalism: 3,
    likeBonus: 2,
    placement
  };
}

function preparedInfoMessage(request: PreparedInfoRequest) {
  const joined = request.sourceTags.join(" ");
  const pharmacy = request.levelId === "witch-pharmacy" || request.scenario?.includes("药房");
  const prefix = pharmacy
    ? request.kind === "bulletin"
      ? "药房公告："
      : request.kind === "flyer"
        ? "取药传单："
        : "问诊短信："
    : request.kind === "bulletin"
      ? "科普时间："
      : request.kind === "flyer"
        ? "小提示："
        : "短信提醒：";
  const isProof = joined.includes("证明") || joined.includes("证据") || request.targetFocus === "evidence";
  const isComfort = joined.includes("安抚") || request.targetFocus === "comfort";
  const isEfficiency = joined.includes("提醒") || request.targetFocus === "efficiency";

  if (pharmacy) {
    if (joined.includes("下毒") || joined.includes("配方")) return `${prefix}配方和用量会公开`.slice(0, 22);
    if (joined.includes("药锅")) return `${prefix}药锅只煮草药汤`.slice(0, 22);
    if (joined.includes("黑猫")) return `${prefix}黑猫是陪诊助手`.slice(0, 22);
    if (joined.includes("药名") || isEfficiency) return `${prefix}先分症状再取药`.slice(0, 22);
    if (joined.includes("药草书") || isProof) return `${prefix}每味药都有记录`.slice(0, 22);
    if (isComfort) return `${prefix}害怕时先量体温`.slice(0, 22);
    if (request.targetFocus === "voice") return `${prefix}问诊可以慢慢说`.slice(0, 22);
    return `${prefix}先问症状再开药`.slice(0, 22);
  }

  if (joined.includes("爪")) return `${prefix}狼爪会定期修剪`.slice(0, 22);
  if (joined.includes("牙") || joined.includes("獠牙")) return `${prefix}狼牙会自然换新`.slice(0, 22);
  if (joined.includes("低音") || request.targetFocus === "voice") return `${prefix}低音也能轻声说`.slice(0, 22);
  if (joined.includes("旧童话") || joined.includes("不可信")) return `${prefix}旧故事不等于本人`.slice(0, 22);
  if (isProof) return `${prefix}热线训练已经合格`.slice(0, 22);
  if (isEfficiency) return `${prefix}先说问题，再给方案`.slice(0, 22);
  if (isComfort) return `${prefix}害怕时可以慢慢说`.slice(0, 22);
  return `${prefix}先听完，再判断`.slice(0, 22);
}

async function attachOutfitImage(outfit: OutfitResult, prompt: string): Promise<OutfitResult> {
  const placement = outfit.placement || inferOutfitPlacement(prompt);
  const imagePrompt = buildOutfitImagePrompt(prompt, placement);

  try {
    const image = await withTimeout(requestFallbackApiImage(imagePrompt), 45000);
    if (image.imageUrl) {
      return { ...outfit, placement, imagePrompt, imageUrl: image.imageUrl };
    }
  } catch (error) {
    console.warn("衣橱图片生成失败，不替换成其他衣服。", error);
  }

  return { ...outfit, placement, imagePrompt };
}

function buildOutfitImagePrompt(prompt: string, placement: OutfitPlacement) {
  const exact = cleanOutfitName(prompt);
  return [
    "为中文像素游戏《反派再就业事务所》生成一张单独服饰/配饰 sprite。",
    `玩家原文：${prompt}`,
    `必须生成的唯一物品：${exact}`,
    `严格按“${exact}”生成，不要同义替换，不要改颜色，不要改成任何不同物品，不要生成整只狼。`,
    `贴图位置参数仅供布局参考：${placement}。不要根据这个位置改变物品内容。`,
    "只画这一件物品本身，透明背景，适合叠加到 chibi 大灰狼身上。",
    "低像素 chibi，16-bit indie pixel art，清晰深色轮廓，小尺寸可读，柔和色彩，不恐怖，不血腥。",
    "正面视角，居中，留少量透明边距，不要文字，不要水印。"
  ].join("\n");
}

function inferOutfitPlacement(prompt: string): OutfitPlacement {
  if (/裤|裤子|短裤|长裤|pants|trousers|shorts/i.test(prompt)) return "legs";
  if (/鞋|靴|袜|shoe|shoes|boots|socks/i.test(prompt)) return "feet";
  if (/帽|帽子|发卡|头饰|hat|cap/i.test(prompt)) return "head";
  if (/眼镜|镜框|墨镜|太阳镜|护目镜|风镜|口罩|面罩|glasses|sunglasses|shades|goggles|mask/i.test(prompt)) return "face";
  if (/耳机|耳麦|耳罩|headset|headphone/i.test(prompt)) return "ears";
  if (/围巾|领结|领带|项链|scarf|bowtie|tie/i.test(prompt)) return "neck";
  if (/本|册|夹|笔记|手套|花|杯|notebook|clipboard|glove/i.test(prompt)) return "hand";
  return "torso";
}

function forceExactPromptOutfit(outfit: OutfitResult, exactName: string, prompt: string): OutfitResult {
  return {
    ...outfit,
    name: exactName,
    placement: inferOutfitPlacement(prompt)
  };
}

function cleanOutfitName(prompt: string) {
  return shortText(prompt.replace(/[，。,.!！?？]/g, "").trim(), "新服饰", 8);
}

function fallbackNeedLine(focus: string) {
  if (focus === "appearance") return "确认不会吓孩子";
  if (focus === "voice") return "请轻声说明";
  if (focus === "efficiency") return "快速给我答案";
  if (focus === "evidence") return "拿出清楚证据";
  return "先安抚一下";
}

function normalizeRoundtable(value: unknown, fallback: RoundtableLine[]): RoundtableLine[] {
  if (!Array.isArray(value)) return fallback.length ? fallback : fallbackRoundtable();
  const lines = value
    .slice(0, 5)
    .map((item) => {
      const speaker = shortText((item as { speaker?: unknown }).speaker, "", 8);
      const line = shortText((item as { line?: unknown }).line, "", 18);
      if (!speaker || !line) return undefined;
      return {
        speaker,
        line,
        className: speakerClassName(speaker)
      };
    })
    .filter(Boolean) as RoundtableLine[];
  return lines.length ? lines : fallbackRoundtable();
}

function fallbackRoundtable(result?: ResultSummary, level: LevelContent = mockLevel): RoundtableLine[] {
  if (level.id === "witch-pharmacy") {
    const served = result?.served?.length ? result.served.slice(0, 4) : level.visitors.slice(0, 4);
    return served.map((visitor, index) => {
      const shortName = "shortName" in visitor ? visitor.shortName || visitor.name : visitor.shortName;
      const className = "className" in visitor ? visitor.className || "frogPatient" : visitor.className;
      const score = "score" in visitor ? visitor.score : 70;
      const lines = score >= 70
        ? ["药方讲清了。", "我愿意复诊。", "她没有吓我。", "记录很认真。"]
        : ["我还想再确认。", "问诊还要更稳。", "说明可以慢点。", "我会再观察。"];
      return {
        speaker: shortText(shortName, level.visitors[index]?.shortName || "患者", 8),
        line: lines[index % lines.length],
        className: shortText(className, level.visitors[index]?.className || "frogPatient", 24)
      };
    });
  }
  const highScore = (result?.averageScore || 0) >= 65;
  return [
    { speaker: "兔妈妈", line: "公告栏让我放心些。", className: "rabbit" },
    { speaker: "小鹿", line: "他声音还要再轻点。", className: "deer" },
    { speaker: "松鼠", line: highScore ? "回复速度能跟上。" : "有时还慢半拍。", className: "squirrel" },
    { speaker: "乌鸦", line: "我会写中立评论。", className: "crow" }
  ];
}

function speakerClassName(speaker: string) {
  if (speaker.includes("青蛙")) return "frogPatient";
  if (speaker.includes("蜗牛")) return "snailPatient";
  if (speaker.includes("蝙蝠")) return "batPatient";
  if (speaker.includes("小熊")) return "bearCubPatient";
  if (speaker.includes("啄木鸟")) return "woodpeckerPatient";
  if (speaker.includes("田鼠")) return "fieldMousePatient";
  if (speaker.includes("兔孩") || speaker.includes("兔子")) return "rabbitChildPatient";
  if (speaker.includes("学徒")) return "ravenApprenticePatient";
  if (speaker.includes("兔")) return "rabbit";
  if (speaker.includes("松鼠")) return "squirrel";
  if (speaker.includes("刺猬")) return "hedgehog";
  if (speaker.includes("鹿")) return "deer";
  if (speaker.includes("乌鸦")) return "crow";
  return "rabbit";
}

async function requestAiJson<T>(
  system: string,
  user: string,
  playkitTimeout: number,
  fallbackTimeout: number,
  options: { modelProfile?: AiModelProfile } = {}
): Promise<T> {
  let newApiError: unknown;

  try {
    return await withTimeout(requestFallbackApiJson<T>(system, user, options.modelProfile), fallbackTimeout);
  } catch (error) {
    newApiError = error;
    console.warn("NewAPI 调用失败，尝试 PlayKit。", error);
  }

  if (hasPlayKitConfig()) {
    try {
      return await withTimeout(requestPlayKitJson<T>(system, user), playkitTimeout);
    } catch (playkitError) {
      console.warn("PlayKit 也失败，使用 mock。", playkitError);
    }
  }

  throw newApiError;
}

function normalizeVisitorReaction(
  value: Partial<VisitorReactionResult>,
  fallback: VisitorReactionResult
): VisitorReactionResult {
  return {
    line: shortText(value.line, fallback.line, 14),
    reason: shortText(value.reason, fallback.reason, 18),
    biasDelta: clampDelta(value.biasDelta, fallback.biasDelta, -12, 4),
    likeDelta: clampDelta(value.likeDelta, fallback.likeDelta, -3, 8),
    nextFocus: normalizeFocus(value.nextFocus, fallback.nextFocus),
    needLine: shortText(value.needLine, fallback.needLine || "", 16) || undefined
  };
}

function normalizeNpcServiceReply(value: Partial<NpcServiceReplyResult>, fallback: NpcServiceReplyResult): NpcServiceReplyResult {
  return {
    line: shortText(value.line, fallback.line, 18),
    reason: shortText(value.reason, fallback.reason, 18),
    biasDelta: clampDelta(value.biasDelta, fallback.biasDelta, -8, 6),
    likeDelta: clampDelta(value.likeDelta, fallback.likeDelta, -5, 8),
    nextLine: shortText(value.nextLine, fallback.nextLine || "", 20) || undefined
  };
}

function normalizeForestRumor(value: Partial<ForestRumorResult>, fallback: ForestRumorResult): ForestRumorResult {
  const tone = value.tone === "support" || value.tone === "doubt" || value.tone === "neutral" ? value.tone : fallback.tone;
  return {
    line: shortText(value.line, fallback.line, 20),
    tone,
    biasDelta: clampDelta(value.biasDelta, fallback.biasDelta, -8, 6),
    likeDelta: clampDelta(value.likeDelta, fallback.likeDelta, -4, 8),
    focus: normalizeFocus(value.focus, fallback.focus)
  };
}

function normalizePreparedInfo(value: Partial<PreparedInfoResult>, fallback: PreparedInfoResult): PreparedInfoResult {
  return {
    name: shortText(value.name, fallback.name, 6),
    message: shortText(value.message, fallback.message, 22),
    reason: shortText(value.reason, fallback.reason, 18),
    effectText: shortText(value.effectText, fallback.effectText, 12),
    targetFocus: normalizeFocus(value.targetFocus, fallback.targetFocus) || fallback.targetFocus
  };
}

function normalizeOutfit(value: Partial<OutfitResult>, fallback: OutfitResult): OutfitResult {
  return {
    name: shortText(value.name, fallback.name, 8),
    reason: shortText(value.reason, fallback.reason, 20),
    effectText: shortText(value.effectText, fallback.effectText, 16),
    appearanceAffinity: clampDelta(value.appearanceAffinity, fallback.appearanceAffinity, -8, 12),
    voiceWarmth: clampDelta(value.voiceWarmth, fallback.voiceWarmth, -8, 12),
    professionalism: clampDelta(value.professionalism, fallback.professionalism, -8, 12),
    likeBonus: clampDelta(value.likeBonus, fallback.likeBonus, 0, 8),
    placement: normalizePlacement(value.placement, fallback.placement),
    imagePrompt: shortText(value.imagePrompt, fallback.imagePrompt || "", 240) || undefined,
    imageUrl: typeof value.imageUrl === "string" ? value.imageUrl : fallback.imageUrl
  };
}

function normalizeMagicPotion(value: Partial<MagicPotion>, fallback: MagicPotion, index: number): MagicPotion {
  const effects = value.effects && typeof value.effects === "object" ? value.effects : fallback.effects;
  return {
    id: typeof value.id === "string" && value.id ? value.id : `${fallback.id}-${index}`,
    name: shortText(value.name, fallback.name, 7),
    story: shortText(value.story, fallback.story, 28),
    effectText: shortText(value.effectText, fallback.effectText, 14),
    cost: Math.max(3, Math.min(6, Math.round(clampNumber(value.cost, fallback.cost)))),
    color: normalizePotionColor(value.color, fallback.color),
    effects: {
      appearanceAffinity: clampDelta(effects.appearanceAffinity, fallback.effects.appearanceAffinity || 0, 0, 12),
      voiceWarmth: clampDelta(effects.voiceWarmth, fallback.effects.voiceWarmth || 0, 0, 12),
      professionalism: clampDelta(effects.professionalism, fallback.effects.professionalism || 0, 0, 12)
    }
  };
}

function normalizePotionColor(value: unknown, fallback: MagicPotion["color"]): MagicPotion["color"] {
  return value === "green" || value === "blue" || value === "gold" || value === "pink" || value === "purple" ? value : fallback;
}

function normalizeFocus(value: unknown, fallback?: PreparedInfoResult["targetFocus"]) {
  return value === "appearance" ||
    value === "voice" ||
    value === "efficiency" ||
    value === "evidence" ||
    value === "comfort"
    ? value
    : fallback;
}

function normalizePlacement(value: unknown, fallback: OutfitPlacement): OutfitPlacement {
  return value === "head" ||
    value === "face" ||
    value === "ears" ||
    value === "neck" ||
    value === "torso" ||
    value === "legs" ||
    value === "feet" ||
    value === "hand"
    ? value
    : fallback;
}

function validShortArray(value: unknown, length: number) {
  if (!Array.isArray(value) || value.length < length) return undefined;
  return value.slice(0, length).map((item) => shortText(item, "", 24)).filter(Boolean);
}

function shortText(value: unknown, fallback: string, max = 18) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return fallback;
  return text.length > max ? text.slice(0, max) : text;
}

function paragraphText(value: unknown, fallback: string, max = 180) {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) return fallback;
  return text.length > max ? text.slice(0, max) : text;
}

function clampNumber(value: unknown, fallback: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(100, Math.round(number)));
}

function clampDelta(value: unknown, fallback: number, min: number, max: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => {
      window.setTimeout(() => reject(new Error("AI request timeout.")), timeoutMs);
    })
  ]);
}
