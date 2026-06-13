import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, RotateCcw, Sparkles, Star } from "lucide-react";
import { CardHand } from "./components/CardHand";
import { AgentTrialScreen } from "./components/AgentTrialScreen";
import { FairyTaleBookScreen } from "./components/FairyTaleBookScreen";
import { ForestPhoneScreen } from "./components/ForestPhoneScreen";
import { GameBoard } from "./components/GameBoard";
import { IntroCutscene } from "./components/IntroCutscene";
import { LevelSelectScreen } from "./components/LevelSelectScreen";
import { NpcCollectionScreen } from "./components/NpcCollectionScreen";
import { PreparationScreen } from "./components/PreparationScreen";
import { ResultScreen } from "./components/ResultScreen";
import { ServiceDesk } from "./components/ServiceDesk";
import { TutorialScreen } from "./components/TutorialScreen";
import { WeekNightScreen } from "./components/WeekNightScreen";
import { WorkwearScreen } from "./components/WorkwearScreen";
import { WolfPanel } from "./components/WolfPanel";
import { customOutfitCost, infoKindOptions, infoTagCost, prepBudget, prepGearCosts } from "./data/aiBoardOptions";
import { assetPrompts } from "./data/assetsPrompts";
import { spriteAssets } from "./data/spriteAssets";
import { levelCatalog, mockLevel } from "./data/mockLevel";
import {
  generateFairyTaleEpilogue,
  generateOutfitAdvice,
  generateForestRumor,
  generateMagicPotions,
  generateNpcServiceReply,
  generatePreparedInfo,
  generateSettlementEvaluation,
  generateVisitorReaction,
  generateWolfBubble,
  loadLevelContent
} from "./services/aiService";
import type {
  CreditDrop,
  EquipmentCard,
  AgentMood,
  AgentMemory,
  FairyTaleEpilogue,
  ForestRumor,
  ForestRumorRequest,
  ForestRumorResult,
  FocusKey,
  GameCard,
  LevelContent,
  MagicPotion,
  NpcServiceReplyRequest,
  NpcServiceReplyResult,
  OutfitRequest,
  PlacedThought,
  PreparedInfoCard,
  PreparedInfoRequest,
  ResultSummary,
  RhythmChallenge,
  RuntimeVisitor,
  ServiceDraft,
  ServedVisitor,
  SpawnEntry,
  SettlementEvaluation,
  ThoughtCard,
  ToolItem,
  VisitorType,
  VisitorReactionRequest,
  VisitorReactionResult,
  WeekEventScene,
  WeekNpcSocialState,
  WeekProcessState,
  WolfReplyKind,
  WolfStats
} from "./types";

type Screen =
  | "title"
  | "agent-trial"
  | "level-select"
  | "intro"
  | "tutorial"
  | "uniform"
  | "prep"
  | "playing"
  | "week-night"
  | "result"
  | "storybook"
  | "collection"
  | "phone";

type ScoreBubble = {
  id: string;
  lane: number;
  score: number;
  trustDelta: number;
  matchLabel?: string;
  ttl: number;
};

type GameState = {
  elapsed: number;
  timeLeft: number;
  dayDuration: number;
  weekDay: number;
  budget: number;
  jobTrust: number;
  tension: number;
  wolfStats: WolfStats;
  rhythm?: RhythmChallenge;
  visitors: RuntimeVisitor[];
  placedThoughts: PlacedThought[];
  served: ServedVisitor[];
  spawnedIds: string[];
  selectedCardId?: string;
  selectedToolId?: string;
  equippedCounts: Record<string, number>;
  cooldowns: Record<string, number>;
  cardCooldowns: Record<string, number>;
  cardUseCounts: Record<string, number>;
  customThoughtCards: ThoughtCard[];
  preparedCards: PreparedInfoCard[];
  rumors: ForestRumor[];
  socialMemory: Record<string, { biasDelta: number; likeDelta: number; trust: number }>;
  pendingServiceReplies: PendingServiceReply[];
  spawnQueue: SpawnEntry[];
  creditDrops: CreditDrop[];
  nextCreditIndex: number;
  scoreBubbles: ScoreBubble[];
  message: string;
  wolfBubble?: string;
  bubbleTtl: number;
  howlCooldown: number;
  boardShake: number;
  wolfShake: number;
};

type PendingVisitorReaction = VisitorReactionRequest & {
  key: string;
  runtimeId: string;
  lane: number;
};

type PendingServiceReply = NpcServiceReplyRequest & {
  key: string;
  runtimeId: string;
  lane: number;
};

type PendingRumorRequest = ForestRumorRequest & {
  key: string;
};

const tickMs = 200;
const boardCols = 5;
const counterProgress = 80;
const queueGap = 12;
const baseQueuePatience = 75;
const queuePatienceStep = 45;
const collectionStorageKey = "villain_reemployment_npc_secret_collection_v2";
const bestStarsStoragePrefix = "villain_reemployment_best_stars_";
const creditDropPlan: Array<Omit<CreditDrop, "id" | "ttl"> & { time: number }> = [
  { time: 1, lane: 0, col: 3, value: 8 },
  { time: 6, lane: 2, col: 4, value: 8 },
  { time: 11, lane: 1, col: 2, value: 10 },
  { time: 17, lane: 0, col: 1, value: 8 },
  { time: 23, lane: 2, col: 2, value: 10 },
  { time: 30, lane: 1, col: 3, value: 8 },
  { time: 38, lane: 0, col: 4, value: 12 },
  { time: 47, lane: 2, col: 1, value: 10 },
  { time: 56, lane: 1, col: 4, value: 12 },
  { time: 66, lane: 0, col: 2, value: 10 },
  { time: 76, lane: 2, col: 3, value: 12 },
  { time: 84, lane: 1, col: 1, value: 10 }
];

export function App() {
  const [levels, setLevels] = useState<LevelContent[]>(levelCatalog);
  const [levelId, setLevelId] = useState(mockLevel.id);
  const level = useMemo(() => levels.find((item) => item.id === levelId) || levels[0], [levelId, levels]);
  const [screen, setScreen] = useState<Screen>("title");
  const [game, setGame] = useState<GameState | null>(null);
  const [result, setResult] = useState<ResultSummary | null>(null);
  const [evaluation, setEvaluation] = useState<SettlementEvaluation | null>(null);
  const [epilogue, setEpilogue] = useState<FairyTaleEpilogue | null>(null);
  const [week, setWeek] = useState<WeekProcessState | null>(null);
  const [preparedCards, setPreparedCards] = useState<PreparedInfoCard[]>([]);
  const [prepGearIds, setPrepGearIds] = useState<string[]>([]);
  const [customOutfits, setCustomOutfits] = useState<EquipmentCard[]>([]);
  const [prepPotions, setPrepPotions] = useState<MagicPotion[]>([]);
  const [selectedPotionIds, setSelectedPotionIds] = useState<string[]>([]);
  const [unlockedVisitorIds, setUnlockedVisitorIds] = useState<string[]>(readCollection());
  const [bestStarsByLevel, setBestStarsByLevel] = useState(() => readBestStarsByLevel(levelCatalog));
  const [phoneTarget, setPhoneTarget] = useState<{ levelId?: string; visitorId?: string }>({});
  const [prepGenerating, setPrepGenerating] = useState(false);
  const [outfitGenerating, setOutfitGenerating] = useState(false);
  const [serviceDraft, setServiceDraft] = useState<ServiceDraft>({
    category: "question",
    tone: "comfort",
    action: "guide"
  });
  const finishingRef = useRef(false);
  const levelLoadStartedRef = useRef(false);
  const requestedReactionKeys = useRef<Set<string>>(new Set());
  const requestedServiceReplyKeys = useRef<Set<string>>(new Set());
  const runIdRef = useRef(0);

  useEffect(() => {
    if (levelLoadStartedRef.current) return;
    levelLoadStartedRef.current = true;
    loadLevelContent().then((content) => {
      setLevels((current) => current.map((item) => (item.id === content.id ? content : item)));
      setPrepGearIds([]);
    });
  }, []);

  useEffect(() => {
    if (screen !== "prep") return;
    let alive = true;
    generateMagicPotions(level).then((potions) => {
      if (!alive) return;
      setPrepPotions(potions);
      setSelectedPotionIds([]);
    });
    return () => {
      alive = false;
    };
  }, [level, screen]);

  useEffect(() => {
    if (screen !== "playing" || !level) return undefined;
    const timer = window.setInterval(() => {
      setGame((current) => (current ? stepGame(current, level, tickMs / 1000) : current));
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [level, screen]);

  useEffect(() => {
    if (screen !== "playing" || !level || !game || result) return;
    const allSpawned = game.spawnedIds.length >= game.spawnQueue.length;
    const finishedVisitors = allSpawned && game.visitors.length === 0 && game.elapsed > 8;
    if (!finishingRef.current && (game.timeLeft <= 0 || finishedVisitors)) {
      finishingRef.current = true;
      finishGame(game, runIdRef.current);
    }
  }, [game, level, result, screen]);

  useEffect(() => {
    if (screen !== "playing" || !level || !game) return;
    const pending = collectVisitorReactionRequests(game, level, requestedReactionKeys.current);
    if (!pending.length) return;
    const runId = runIdRef.current;
    pending.forEach((request) => requestedReactionKeys.current.add(request.key));
    pending.forEach((request) => {
      generateVisitorReaction(request).then((reaction) => {
        if (runIdRef.current !== runId || finishingRef.current) return;
        setGame((current) => (current ? applyVisitorReaction(current, request, reaction) : current));
      });
    });
  }, [game, level, screen]);

  useEffect(() => {
    if (screen !== "playing" || !game) return;
    const pending = game.pendingServiceReplies.filter((request) => !requestedServiceReplyKeys.current.has(request.key));
    if (!pending.length) return;
    const runId = runIdRef.current;
    pending.forEach((request) => requestedServiceReplyKeys.current.add(request.key));
    pending.forEach((request) => {
      generateNpcServiceReply(request).then((reply) => {
        if (runIdRef.current !== runId || finishingRef.current) return;
        setGame((current) => (current ? applyServiceReply(current, request, reply) : current));
      });
    });
  }, [game, screen]);

  useEffect(() => {
    if (screen !== "playing") return undefined;
    function onKeyDown(event: KeyboardEvent) {
      if (/^[a-z]$/i.test(event.key)) {
        handleRhythmInput(event.key.toLowerCase());
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [level, screen]);

  const selectedCard = useMemo(() => {
    if (!game || !level || !game.selectedCardId) return undefined;
    return [...level.thoughtCards, ...level.equipmentCards, ...customOutfits].find((card) => card.id === game.selectedCardId);
  }, [customOutfits, game, level]);

  const selectedThought = selectedCard?.type === "thought" ? selectedCard : undefined;
  const selectedEquipment = selectedCard?.type === "equipment" ? selectedCard : undefined;

  const equippedEquipment = useMemo(() => {
    if (!level || !game) return [];
    return [...level.equipmentCards, ...customOutfits].filter((card) => (game.equippedCounts[card.id] || 0) > 0);
  }, [customOutfits, game, level]);

  const prepPointsLeft = useMemo(() => {
    const cardCost = preparedCards.reduce((sum, card) => sum + card.prepCost, 0);
    const equipmentCards = level ? [...level.equipmentCards, ...customOutfits] : customOutfits;
    const gearCost = prepGearIds.reduce((sum, id) => sum + prepCostForGear(id, equipmentCards), 0);
    const potionCost = prepPotions.filter((potion) => selectedPotionIds.includes(potion.id)).reduce((sum, potion) => sum + potion.cost, 0);
    return (level?.prepBudget || prepBudget) - cardCost - gearCost - potionCost;
  }, [customOutfits, level, preparedCards, prepGearIds, prepPotions, selectedPotionIds]);

  function startLevel() {
    const nextWeek = createWeekState(level.id);
    setWeek(nextWeek);
    startWeekDay(nextWeek);
  }

  function startWeekDay(activeWeek: WeekProcessState) {
    runIdRef.current += 1;
    finishingRef.current = false;
    requestedReactionKeys.current.clear();
    requestedServiceReplyKeys.current.clear();
    setResult(null);
    setEvaluation(null);
    setEpilogue(null);
    setGame(createInitialGame(level, preparedCards, prepGearIds, prepPointsLeft, customOutfits, selectedPotions(), activeWeek));
    setScreen("playing");
  }

  function continueWeek() {
    if (!week) return;
    const nextWeek = { ...week, day: Math.min(week.maxDays, week.day + 1) };
    setWeek(nextWeek);
    startWeekDay(nextWeek);
  }

  function selectLevel(nextLevelId: string) {
    setLevelId(nextLevelId);
    setGame(null);
    setResult(null);
    setEvaluation(null);
    setEpilogue(null);
    setWeek(null);
    setPreparedCards([]);
    setPrepGearIds([]);
    setCustomOutfits([]);
    setPrepPotions([]);
    setSelectedPotionIds([]);
    setWeek(null);
    setScreen("intro");
  }

  async function createPreparedInfo(request: PreparedInfoRequest) {
    const kindConfig = infoKindOptions.find((item) => item.kind === request.kind)!;
    const totalCost = kindConfig.cost + request.sourceTags.length * infoTagCost;
    if (prepPointsLeft < totalCost || prepGenerating) return;
    setPrepGenerating(true);
    try {
      const aiInfo = await generatePreparedInfo(request);
      const id = `ai-${request.kind}-${Date.now()}`;
      setPreparedCards((current) => [
        ...current,
        {
          id,
          type: "thought",
          name: aiInfo.name,
          icon: kindConfig.icon,
          cost: 0,
          prepCost: totalCost,
          cooldown: 0,
          dwellSeconds: kindConfig.dwellSeconds,
          effectText: aiInfo.effectText,
          imagePrompt: `${assetPrompts.aiBoard}，${aiInfo.message}`,
          kind: request.kind,
          lane: request.lane,
          col: request.col,
          message: aiInfo.message,
          aiReason: aiInfo.reason,
          targetFocus: aiInfo.targetFocus,
          sourceTags: request.sourceTags
        }
      ]);
    } finally {
      setPrepGenerating(false);
    }
  }

  function removePreparedInfo(id: string) {
    setPreparedCards((current) => current.filter((card) => card.id !== id));
  }

  function togglePrepGear(card: EquipmentCard) {
    const cost = prepCostForGear(card.id, [...(level?.equipmentCards || []), ...customOutfits]);
    const selected = prepGearIds.includes(card.id);
    if (!selected && prepPointsLeft < cost) return;
    setPrepGearIds((current) => (selected ? current.filter((id) => id !== card.id) : [...current, card.id]));
  }

  function selectedPotions() {
    return prepPotions.filter((potion) => selectedPotionIds.includes(potion.id));
  }

  function togglePrepPotion(potion: MagicPotion) {
    const selected = selectedPotionIds.includes(potion.id);
    if (!selected && prepPointsLeft < potion.cost) return;
    setSelectedPotionIds((current) => (selected ? current.filter((id) => id !== potion.id) : [...current, potion.id]));
  }

  async function createCustomOutfit(request: OutfitRequest) {
    if (outfitGenerating || prepPointsLeft < customOutfitCost || !request.prompt.trim()) return;
    setOutfitGenerating(true);
    try {
      const outfit = await generateOutfitAdvice(request);
      const id = `outfit-${Date.now()}`;
      const card: EquipmentCard = {
        id,
        type: "equipment",
        name: inferOutfitName(request.prompt, outfit.name),
        icon: "衣",
        cost: 0,
        prepCost: customOutfitCost,
        cooldown: 0,
        effectText: outfit.effectText,
        bubble: outfit.reason,
        visualClass: customOutfitVisualClass(outfit.placement),
        customImageUrl: outfit.imageUrl,
        customPlacement: outfit.placement,
        maxStacks: 1,
        effects: {
          appearanceAffinity: outfit.appearanceAffinity,
          voiceWarmth: outfit.voiceWarmth,
          professionalism: outfit.professionalism
        },
        imagePrompt: outfit.imagePrompt || `${assetPrompts.wolfBase}，${request.prompt}`,
        aiReason: outfit.reason,
        outfitPrompt: request.prompt,
        likeBonus: outfit.likeBonus,
        isCustom: true
      };
      setCustomOutfits((current) => [...current, card]);
      setPrepGearIds((current) => [...new Set([...current, id])]);
    } finally {
      setOutfitGenerating(false);
    }
  }

  async function finishGame(finalGame: GameState, _runId: number) {
    if (!level || screen !== "playing" || result) return;
    const completedServed = [...finalGame.served, ...scoreUnservedVisitors(finalGame, level)];
    const averageScore = completedServed.length
      ? Math.round(completedServed.reduce((sum, item) => sum + item.score, 0) / completedServed.length)
      : 0;
    const daySummary = {
      day: finalGame.weekDay,
      served: completedServed,
      averageScore,
      jobTrust: finalGame.jobTrust,
      bestCardName: bestCardName(finalGame.cardUseCounts, level, finalGame.customThoughtCards, customOutfits)
    };
    const activeWeek = week && week.levelId === level.id ? week : createWeekState(level.id, finalGame.weekDay);
    const nextWeek = recordWeekDay(activeWeek, daySummary, level);
    const sharedSecretIds = finalGame.served.filter((item) => item.sharedSecret).map((item) => item.visitorId).filter(Boolean) as string[];
    const nextUnlocked = mergeUnlockedVisitors(unlockedVisitorIds, sharedSecretIds);
    setUnlockedVisitorIds(nextUnlocked);
    saveCollection(nextUnlocked);
    setWeek(nextWeek);
    setGame(null);
    setResult(null);
    setEvaluation(null);
    setEpilogue(null);
    setScreen("week-night");
  }

  async function finalizeWeek() {
    if (!week || !level) return;
    const summary = buildWeekFinalSummary(week, level);
    setBestStarsByLevel((current) => ({
      ...current,
      [level.id]: saveBestStars(level.id, summary.stars)
    }));
    saveResultCookie(summary);
    const sharedSecretIds = summary.served.filter((item) => item.sharedSecret).map((item) => item.visitorId).filter(Boolean) as string[];
    const nextUnlocked = mergeUnlockedVisitors(unlockedVisitorIds, sharedSecretIds);
    setUnlockedVisitorIds(nextUnlocked);
    saveCollection(nextUnlocked);
    setResult(summary);
    setEpilogue(null);
    setEvaluation(null);
    setScreen("result");
    const runId = runIdRef.current;
    const [nextEvaluation, nextEpilogue] = await Promise.all([
      generateSettlementEvaluation(summary, level),
      generateFairyTaleEpilogue(summary, level)
    ]);
    if (runIdRef.current === runId) {
      setEvaluation(nextEvaluation);
      setEpilogue(nextEpilogue);
    }
  }

  function applyWeekSocialChange(visitorId: string, delta: { trustDelta: number; biasDelta: number; clue?: string; giftId?: string }) {
    setWeek((current) => {
      if (!current) return current;
      const previous = current.social[visitorId] || createSocialRecord(visitorId, current.day);
      return {
        ...current,
        social: {
          ...current.social,
          [visitorId]: {
            ...previous,
            trust: clamp(previous.trust + delta.trustDelta),
            biasShift: Math.max(-45, Math.min(30, previous.biasShift + delta.biasDelta)),
            contactCount: previous.contactCount + 1,
            giftIds: delta.giftId ? [...new Set([...previous.giftIds, delta.giftId])] : previous.giftIds,
            clues: delta.clue ? [...new Set([...previous.clues, delta.clue])].slice(-5) : previous.clues
          }
        }
      };
    });
  }

  function applyWeekEventScene(scene: WeekEventScene) {
    setWeek((current) => {
      if (!current || current.eventScene) return current;
      let social = { ...current.social };
      for (const impact of scene.impacts) {
        const previous = social[impact.visitorId] || createSocialRecord(impact.visitorId, current.day);
        social = {
          ...social,
          [impact.visitorId]: {
            ...previous,
            trust: clamp(previous.trust + impact.trustDelta),
            biasShift: Math.max(-45, Math.min(30, previous.biasShift + impact.biasDelta)),
            clues: [...new Set([...previous.clues, scene.title])].slice(-5)
          }
        };
      }
      return { ...current, social, eventScene: scene };
    });
  }

  function restart() {
    runIdRef.current += 1;
    finishingRef.current = false;
    requestedReactionKeys.current.clear();
    requestedServiceReplyKeys.current.clear();
    setScreen("title");
    setGame(null);
    setResult(null);
    setEvaluation(null);
    setEpilogue(null);
    setPreparedCards([]);
    setPrepGearIds([]);
    setCustomOutfits([]);
  }

  function selectCard(card: GameCard) {
    if (!game) return;
    setGame({ ...game, selectedCardId: game.selectedCardId === card.id ? undefined : card.id, selectedToolId: undefined });
  }

  function placeThought(lane: number, col: number) {
    if (!game) return;
    if (!selectedThought) {
      setGame({ ...game, boardShake: 0.45, message: "绿色卡才能放到路线。" });
      return;
    }
    const occupied = game.placedThoughts.some((item) => item.lane === lane && item.col === col);
    if (occupied || game.budget < selectedThought.cost || (game.cardCooldowns[selectedThought.id] || 0) > 0) return;
    setGame({
      ...game,
      budget: game.budget - selectedThought.cost,
      placedThoughts: [
        ...game.placedThoughts,
        { instanceId: `${selectedThought.id}-${lane}-${col}-${Date.now()}`, cardId: selectedThought.id, lane, col }
      ],
      selectedCardId: undefined,
      cardCooldowns: { ...game.cardCooldowns, [selectedThought.id]: selectedThought.cooldown },
      cardUseCounts: addUse(game.cardUseCounts, selectedThought.id),
      message: `${selectedThought.name} 已放到 ${lane + 1} 号路线。`
    });
  }

  function useEquipmentOnWolf() {
    if (!game) return;
    if (!selectedEquipment) {
      setGame({ ...game, wolfShake: 0.45, message: `蓝色卡才能给${level.protagonist.shortName}。` });
      return;
    }
    const currentStacks = game.equippedCounts[selectedEquipment.id] || 0;
    if (
      currentStacks >= selectedEquipment.maxStacks ||
      game.budget < selectedEquipment.cost ||
      (game.cardCooldowns[selectedEquipment.id] || 0) > 0
    ) {
      return;
    }
    setGame({
      ...game,
      budget: game.budget - selectedEquipment.cost,
      wolfStats: applyWolfEffects(game.wolfStats, selectedEquipment.effects),
      equippedCounts: { ...game.equippedCounts, [selectedEquipment.id]: currentStacks + 1 },
      cardCooldowns: { ...game.cardCooldowns, [selectedEquipment.id]: selectedEquipment.cooldown },
      cardUseCounts: addUse(game.cardUseCounts, selectedEquipment.id),
      selectedCardId: undefined,
      wolfBubble: selectedEquipment.bubble,
      bubbleTtl: 3.5,
      message: `${level.protagonist.shortName}使用了 ${selectedEquipment.name}。`
    });
    refreshWolfBubble(selectedEquipment.name, selectedEquipment.bubble);
  }

  function useTool(tool: ToolItem) {
    if (!game || (game.cooldowns[tool.id] || 0) > 0) return;
    if (tool.id === "tea") {
      const fallback = level.id === "witch-pharmacy" ? "我先问清症状。" : "我可以慢慢说。";
      setGame({
        ...game,
        cooldowns: { ...game.cooldowns, [tool.id]: tool.cooldown },
        tension: Math.max(0, game.tension - 28),
        wolfBubble: fallback,
        bubbleTtl: 3.5,
        message: `${tool.name}让${level.protagonist.shortName}稳住了呼吸。`
      });
      refreshWolfBubble(tool.name, fallback);
      return;
    }
    setGame({ ...game, selectedToolId: game.selectedToolId === tool.id ? undefined : tool.id, selectedCardId: undefined });
  }

  function clickVisitor(runtimeId: string) {
    if (!level || !game || game.selectedToolId !== "dissolver") return;
    const tool = level.tools.find((item) => item.id === "dissolver");
    if (!tool || (game.cooldowns.dissolver || 0) > 0) return;
    setGame({
      ...game,
      cooldowns: { ...game.cooldowns, dissolver: tool.cooldown },
      selectedToolId: undefined,
      visitors: game.visitors.map((visitor) =>
        visitor.runtimeId === runtimeId ? { ...visitor, bias: clamp(visitor.bias - 20), like: clamp(visitor.like + 3) } : visitor
      ),
      wolfBubble: level.id === "witch-pharmacy" ? "疑虑少一点了。" : "误会少一点了。",
      bubbleTtl: 3,
      message: `${tool.name}生效了。`
    });
    refreshWolfBubble(tool.name, level.id === "witch-pharmacy" ? "疑虑少一点了。" : "误会少一点了。");
  }

  function collectCredit(dropId: string) {
    if (!game) return;
    const drop = game.creditDrops.find((item) => item.id === dropId);
    if (!drop) return;
    setGame({
      ...game,
      budget: Math.min(99, game.budget + drop.value),
      creditDrops: game.creditDrops.filter((item) => item.id !== dropId),
      message: `收集信用 +${drop.value}，可以买卡了。`
    });
  }

  function submitService(nextDraft = serviceDraft) {
    if (!game || !level) return;
    const target = counterVisitor(game.visitors);
    if (!target) {
      setGame({ ...game, message: "还没有客户到柜台。" });
      return;
    }

    const type = findVisitor(level.visitors, target.visitorId);
    const serviceQuality = calculateServiceQuality(target.currentFocus, nextDraft, target.serviceWait);
    const serviceLabel = describeService(nextDraft);
    const servedVisitor: RuntimeVisitor = {
      ...target,
      serviceQuality,
      serviceLabel,
      bias: clamp(target.bias - Math.max(0, Math.round(serviceQuality * 0.24))),
      like: clamp(target.like + Math.max(2, Math.round(serviceQuality * 0.34)))
    };
    const score = calculateVisitorScore(servedVisitor, type, game.wolfStats, game.equippedCounts, level);
    const trustDelta = Math.max(-10, Math.min(13, Math.round((score - 60) / 5)));
    const matchCount =
      servedVisitor.matchCount + equipmentMatchCount(servedVisitor.currentFocus, game.equippedCounts) + serviceMatchCount(servedVisitor.currentFocus, nextDraft);
    const fallbackLine = serviceWolfLine(nextDraft, score);

    setGame({
      ...game,
      visitors: game.visitors.filter((visitor) => visitor.runtimeId !== target.runtimeId),
      served: [
        ...game.served,
        {
          id: target.runtimeId,
          visitorId: target.visitorId,
          name: type.name,
          shortName: type.shortName,
          className: type.className,
          focus: servedVisitor.currentFocus,
          personality: type.fact,
          score,
          trustDelta,
          waitSeconds: Math.round(target.serviceWait),
          serviceLabel,
          sharedSecret: true
        }
      ],
      budget: Math.min(99, game.budget + Math.max(4, trustDelta + 6)),
      jobTrust: clamp(game.jobTrust + trustDelta),
      tension: Math.max(0, game.tension + (score >= 70 ? -8 : 8)),
      scoreBubbles: [
        ...game.scoreBubbles,
        {
          id: `${target.runtimeId}-score`,
          lane: target.lane,
          score,
          trustDelta,
          matchLabel: matchCount ? `匹配+${matchCount}` : undefined,
          ttl: 3
        }
      ],
      wolfBubble: fallbackLine,
      bubbleTtl: 3.5,
      message: `${type.shortName}收到${serviceLabel}，给了 ${score} 分。`
    });
    refreshWolfBubble(`${type.shortName}${serviceLabel}`, fallbackLine);
  }

  function quickServe(kind: WolfReplyKind) {
    const nextDraft = serviceDraftForReply(kind);
    setServiceDraft(nextDraft);
    submitService(nextDraft);
  }

  function handleServiceIntervention(kind: WolfReplyKind) {
    if (!level) return;
    const nextDraft = serviceDraftForReply(kind);
    setServiceDraft(nextDraft);
    setGame((current) => {
      if (!current?.rhythm) return current;
      const rhythm = current.rhythm;
      if (rhythm.failed) return current;
      const target = current.visitors.find((visitor) => visitor.runtimeId === rhythm.visitorRuntimeId);
      if (!target) return current;
      const type = findVisitor(level.visitors, target.visitorId);
      const matched = interventionMatches(target.currentFocus, kind);
      const nextMood: AgentMood = matched ? "softened" : "tense";
      const nextRhythm: RhythmChallenge = {
        ...rhythm,
        index: rhythm.index + 1,
        hits: rhythm.hits + (matched ? 1 : 0),
        misses: rhythm.misses + (matched ? 0 : 1),
        started: true
      };
      const visitors = current.visitors.map((visitor) =>
        visitor.runtimeId === target.runtimeId
          ? {
              ...visitor,
              agentMemory: {
                ...visitor.agentMemory,
                mood: nextMood,
                trust: clamp(visitor.agentMemory.trust + (matched ? 6 : -5)),
                belief: matched ? "他回应到重点了。" : "他好像没听懂重点。"
              },
              reactionLine: matched ? interventionPositiveLine(kind, type) : interventionMissLine(kind, type),
              reactionReason: matched ? "回应合适" : "重点偏了",
              reactionTtl: 2.8
            }
          : visitor
      );
      const nextGame = {
        ...current,
        visitors,
        rhythm: nextRhythm,
        message: matched ? `${type.shortName}稍微放心了。` : `${type.shortName}还在犹豫。`
      };
      if (nextRhythm.index >= nextRhythm.sequence.length) {
        return resolveRhythmResult(nextGame, level, nextRhythm);
      }
      return nextGame;
    });
  }

  function handleRhythmInput(rawKey: string) {
    if (!level) return;
    const key = rawKey.toLowerCase();
    setGame((current) => {
      if (!current?.rhythm) return current;
      const rhythm = current.rhythm;
      if (rhythm.failed) return current;
      const expected = rhythm.sequence[rhythm.index];
      const matched = key === expected;
      const nextRhythm: RhythmChallenge = matched
        ? { ...rhythm, index: rhythm.index + 1, hits: rhythm.hits + 1, started: true }
        : { ...rhythm, misses: rhythm.misses + 1, started: true, failed: true, failTtl: 2, wrongIndex: rhythm.index };
      if (!matched) {
        return { ...current, rhythm: nextRhythm, message: "按错了，这位客户准备离开。" };
      }
      if (nextRhythm.index >= nextRhythm.sequence.length) {
        return resolveRhythmResult(current, level, nextRhythm);
      }
      return { ...current, rhythm: nextRhythm, message: matched ? "回应节奏命中。" : "节奏按错了。" };
    });
  }

  function refreshWolfBubble(context: string, fallback: string) {
    const runId = runIdRef.current;
    generateWolfBubble(context, level.protagonist.name).then((line) => {
      if (runIdRef.current !== runId || finishingRef.current) return;
      setGame((current) => (current ? { ...current, wolfBubble: line || fallback, bubbleTtl: 3.5 } : current));
    });
  }

  if (screen === "title") {
    return (
      <main className="title-screen">
        <div className="title-office">
          <div className="pixel-sign">反派再就业事务所</div>
          <div className="frontdesk-bubble one">先坐，别急。</div>
          <div className="frontdesk-bubble two">茶还热着。</div>
          <div className="frontdesk-bubble three">我们听本人说。</div>
          <div className="frontdesk-bubble four">旧账先放桌上。</div>
          <div className="frontdesk-bubble five">简历还能重写。</div>
          <div className="frontdesk-bubble six">门没有关。</div>
          <img alt="" className="title-shiba" src={spriteAssets.staff.shibaFrontdesk} />
          <div className="title-counter" />
        </div>
        <section className="title-copy">
          <p className="eyebrow">事务所营业中</p>
          <h1>反派再就业事务所</h1>
          <h2>别急着翻旧账</h2>
          <p className="pre-copy">
            有些来客一进门就说：“我不是故事里那样。”柴犬前台先倒茶，再把传闻、事实和本人经历分开放好。
          </p>
          <div className="title-actions">
            <button className="primary-button" onClick={() => setScreen("agent-trial")} type="button">
              <Sparkles size={18} />
              新版 Agent 试岗
            </button>
            <button className="primary-button" onClick={() => setScreen("level-select")} type="button">
              <Sparkles size={18} />
              旧版关卡
            </button>
            <button className="secondary-button" onClick={() => setScreen("collection")} type="button">
              角色档案
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (screen === "agent-trial") {
    return <AgentTrialScreen levels={levels} onBack={() => setScreen("title")} />;
  }

  if (screen === "level-select") {
    return (
      <LevelSelectScreen
        bestStarsByLevel={bestStarsByLevel}
        levels={levels}
        onCollection={() => setScreen("collection")}
        onSelect={selectLevel}
      />
    );
  }

  if (screen === "collection") {
    return (
      <NpcCollectionScreen
        levels={levels}
        unlockedIds={unlockedVisitorIds}
        onBack={() => setScreen("title")}
        onOpenPhone={(targetLevelId, targetVisitorId) => {
          setPhoneTarget({ levelId: targetLevelId, visitorId: targetVisitorId });
          setScreen("phone");
        }}
      />
    );
  }

  if (screen === "phone") {
    return (
      <ForestPhoneScreen
        initialLevelId={phoneTarget.levelId}
        initialVisitorId={phoneTarget.visitorId}
        levels={levels}
        unlockedIds={unlockedVisitorIds}
        onBack={() => setScreen("collection")}
      />
    );
  }

  if (screen === "intro") {
    return <IntroCutscene level={level} onNext={() => setScreen("tutorial")} />;
  }

  if (screen === "tutorial") {
    return <TutorialScreen level={level} onStart={() => setScreen("uniform")} />;
  }

  if (screen === "uniform") {
    return (
      <WorkwearScreen
        level={level}
        onComplete={() => {
          setPrepGearIds([level.uniformEquipmentId]);
          setScreen("prep");
        }}
      />
    );
  }

  if (screen === "prep") {
    return (
      <PreparationScreen
        equipmentCards={[...level.equipmentCards, ...customOutfits]}
        generating={prepGenerating}
        level={level}
        potions={prepPotions}
        prepBudget={level.prepBudget || prepBudget}
        pointsLeft={prepPointsLeft}
        preparedCards={preparedCards}
        selectedGearIds={prepGearIds}
        selectedPotionIds={selectedPotionIds}
        onCreateInfo={createPreparedInfo}
        onDrinkPotion={togglePrepPotion}
        onRemoveInfo={removePreparedInfo}
        onStart={startLevel}
      />
    );
  }

  if (screen === "week-night" && week) {
    return (
      <WeekNightScreen
        level={level}
        week={week}
        onContinue={continueWeek}
        onEventResolved={applyWeekEventScene}
        onFinish={finalizeWeek}
        onSocialChange={applyWeekSocialChange}
      />
    );
  }

  if (screen === "result" && result) {
    return (
      <ResultScreen
        bookLoading={!epilogue}
        level={level}
        result={result}
        evaluation={evaluation || undefined}
        loading={!evaluation}
        onOpenBook={() => setScreen("storybook")}
        onRestart={restart}
      />
    );
  }

  if (screen === "storybook" && result) {
    return (
      <FairyTaleBookScreen
        epilogue={epilogue}
        level={level}
        loading={!epilogue}
        result={result}
        onClose={() => setScreen("level-select")}
      />
    );
  }

  if (!game) return null;
  const activeCounterVisitor = counterVisitor(game.visitors);
  const activeCounterType = activeCounterVisitor ? findVisitor(level.visitors, activeCounterVisitor.visitorId) : undefined;

  return (
    <main className={`play-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <header className="top-hud">
        <div>
          <p className="eyebrow">{level.chapter}</p>
          <h1>{level.subtitle} · 第 {game.weekDay} 天</h1>
        </div>
        <div className="hud-stat">
          <Clock size={18} />
          <strong>{Math.max(0, Math.ceil(game.timeLeft))}秒</strong>
        </div>
        <div className="hud-stat">
          <Star size={18} />
          <strong>岗位信任 {Math.round(game.jobTrust)}</strong>
        </div>
        <div className="hud-stat budget">
          <span>信</span>
          <strong>{Math.floor(game.budget)}</strong>
        </div>
        <button className="icon-button" onClick={restart} title="重新开始" type="button">
          <RotateCcw size={18} />
        </button>
      </header>

      <section className="game-layout">
        <WolfPanel
          bubble={game.wolfBubble}
          customLayers={equippedEquipment.filter((item) => item.customImageUrl)}
          equippedClasses={equippedEquipment.map((item) => item.visualClass)}
          equippedNames={equippedEquipment.map((item) => item.name)}
          highlighted={Boolean(selectedEquipment)}
          level={level}
          selectedEquipment={selectedEquipment}
          shaken={game.wolfShake > 0}
          statusMessage={game.message}
          stats={game.wolfStats}
          onUseEquipment={useEquipmentOnWolf}
        />
        <GameBoard
          level={level}
          creditDrops={game.creditDrops}
          placedThoughts={game.placedThoughts}
          scoreBubbles={game.scoreBubbles}
          selectedThought={selectedThought}
          selectedToolId={game.selectedToolId}
          rhythm={game.rhythm}
          shaken={game.boardShake > 0}
          speakingVisitorId={visibleSpeakerId(game.visitors)}
          thoughtCards={[...level.thoughtCards, ...game.customThoughtCards]}
          visitorTypes={level.visitors}
          visitors={game.visitors}
          onCollectCredit={collectCredit}
          onPlaceThought={placeThought}
          onVisitorClick={clickVisitor}
        />
      </section>

      <section className="bottom-command-zone">
        <ServiceDesk
          activeVisitor={activeCounterVisitor}
          activeType={activeCounterType}
          level={level}
          rhythm={game.rhythm}
          onRhythmInput={handleRhythmInput}
        />
        <CardHand
          budget={game.budget}
          cardCooldowns={game.cardCooldowns}
          cooldowns={game.cooldowns}
          equipmentCards={[]}
          equippedCounts={game.equippedCounts}
          selectedCardId={game.selectedCardId}
          selectedToolId={game.selectedToolId}
          thoughtCards={level.thoughtCards}
          tools={level.tools}
          onSelectCard={selectCard}
          onUseTool={useTool}
        />
      </section>
    </main>
  );
}

function createWeekState(levelId: string, day = 1): WeekProcessState {
  return {
    levelId,
    day,
    maxDays: 5,
    daySummaries: [],
    social: {}
  };
}

function recordWeekDay(week: WeekProcessState, summary: WeekProcessState["daySummaries"][number], level: LevelContent): WeekProcessState {
  let social = { ...week.social };
  for (const served of summary.served) {
    if (!served.visitorId) continue;
    const previous = social[served.visitorId] || createSocialRecord(served.visitorId, summary.day);
    const scoreTrust = Math.round((served.score - 55) / 8);
    const scoreBias = served.score >= 75 ? -5 : served.score >= 55 ? -2 : 4;
    social = {
      ...social,
      [served.visitorId]: {
        ...previous,
        trust: clamp(previous.trust + scoreTrust + (served.sharedSecret ? 3 : 0)),
        biasShift: Math.max(-45, Math.min(30, previous.biasShift + scoreBias)),
        metDays: [...new Set([...previous.metDays, summary.day])],
        clues: served.sharedSecret
          ? [...new Set([...previous.clues, findVisitor(level.visitors, served.visitorId).secret || "愿意多说一点。"])].slice(-5)
          : previous.clues
      }
    };
  }
  return {
    ...week,
    daySummaries: [...week.daySummaries.filter((item) => item.day !== summary.day), summary].sort((a, b) => a.day - b.day),
    social
  };
}

function createSocialRecord(visitorId: string, day: number): WeekNpcSocialState {
  return {
    visitorId,
    trust: 35,
    biasShift: 0,
    contactCount: 0,
    giftIds: [],
    clues: [],
    metDays: [day]
  };
}

function buildSocialMemory(week: WeekProcessState): GameState["socialMemory"] {
  return Object.fromEntries(
    Object.entries(week.social).map(([visitorId, record]) => [
      visitorId,
      {
        biasDelta: record.biasShift,
        likeDelta: Math.round((record.trust - 35) / 2),
        trust: record.trust
      }
    ])
  );
}

function weekDayDuration(day: number) {
  return day === 1 ? 38 : day === 2 ? 42 : 46;
}

function dayBiasModifier(day: number, trust: number) {
  if (day === 1) return 14;
  if (day === 2) return trust > 45 ? 4 : 9;
  if (day === 3) return trust > 50 ? 0 : 5;
  if (day === 4) return trust > 56 ? -3 : 3;
  return trust > 60 ? -6 : 0;
}

function dayArrivalLine(level: LevelContent, day: number, type: VisitorType, trust: number) {
  const pharmacy = level.id === "witch-pharmacy";
  if (day === 1) return pharmacy ? `${type.shortName}先躲在门边。` : `${type.shortName}远远站着。`;
  if (trust >= 62) return `${type.shortName}主动打招呼。`;
  if (trust >= 48) return `${type.shortName}小声说又来了。`;
  if (day >= 4) return `${type.shortName}还在观望。`;
  return undefined;
}

function buildWeekFinalSummary(week: WeekProcessState, level: LevelContent): ResultSummary {
  const served = week.daySummaries.flatMap((day) =>
    day.served.map((visitor) => {
      const social = visitor.visitorId ? week.social[visitor.visitorId] : undefined;
      const socialBonus = social ? Math.round((social.trust - 35) / 5) - Math.round(social.biasShift / 6) : 0;
      return {
        ...visitor,
        score: Math.max(5, Math.min(100, visitor.score + socialBonus)),
        serviceLabel: `${visitor.serviceLabel || "试岗"} · 第${day.day}天`
      };
    })
  );
  const averageScore = served.length ? Math.round(served.reduce((sum, visitor) => sum + visitor.score, 0) / served.length) : 0;
  const socialVotes = buildWeekVoteLines(week, level);
  return {
    averageScore,
    stars: scoreToStars(averageScore),
    served,
    jobTrust: week.daySummaries.length
      ? Math.round(week.daySummaries.reduce((sum, item) => sum + item.jobTrust, 0) / week.daySummaries.length)
      : 0,
    bestCardName: bestWeeklyCardName(week) || level.thoughtCards[0]?.name || "",
    weekProcess: {
      days: week.daySummaries,
      social: week.social,
      eventTitle: week.eventScene?.title,
      voteLines: socialVotes
    }
  };
}

function buildWeekVoteLines(week: WeekProcessState, level: LevelContent): WeekEventScene["lines"] {
  return Object.values(week.social).slice(0, 8).map((record) => {
    const visitor = findVisitor(level.visitors, record.visitorId);
    const approve = record.trust + Math.max(0, -record.biasShift) >= 58;
    return {
      speakerId: visitor.id,
      speaker: visitor.shortName,
      className: visitor.className,
      line: approve ? "我同意他留下继续做这份工作。" : "我还想再观察一阵。"
    };
  });
}

function bestWeeklyCardName(week: WeekProcessState) {
  const counts = new Map<string, number>();
  for (const day of week.daySummaries) {
    if (!day.bestCardName) continue;
    counts.set(day.bestCardName, (counts.get(day.bestCardName) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

function createInitialGame(
  level: LevelContent,
  preparedCards: PreparedInfoCard[] = [],
  prepGearIds: string[] = [],
  prepPointsLeft = 0,
  customOutfits: EquipmentCard[] = [],
  prepPotions: MagicPotion[] = [],
  weekState: WeekProcessState = createWeekState(level.id)
): GameState {
  const equipmentCards = [...level.equipmentCards, ...customOutfits];
  const equippedCounts = Object.fromEntries(prepGearIds.map((id) => [id, 1]));
  const prepGear = equipmentCards.filter((card) => prepGearIds.includes(card.id));
  const wolfStats = prepPotions.reduce(
    (stats, potion) => applyWolfEffects(stats, potion.effects),
    prepGear.reduce((stats, card) => applyWolfEffects(stats, card.effects), { ...level.initialWolfStats })
  );
  const placedThoughts = preparedCards.map<PlacedThought>((card) => ({
    instanceId: `${card.id}-prep`,
    cardId: card.id,
    lane: card.lane,
    col: card.col
  }));
  const spawnQueue = createSpawnQueue(level, weekState);
  const dayDuration = weekDayDuration(weekState.day);
  const socialMemory = buildSocialMemory(weekState);

  return {
    elapsed: 0,
    timeLeft: dayDuration,
    dayDuration,
    weekDay: weekState.day,
    budget: 10 + Math.max(0, prepPointsLeft),
    jobTrust: 50,
    tension: 45,
    wolfStats,
    visitors: [],
    placedThoughts,
    served: [],
    spawnedIds: [],
    equippedCounts,
    cooldowns: { tea: 0, dissolver: 0 },
    cardCooldowns: {},
    cardUseCounts: {},
    customThoughtCards: preparedCards,
    preparedCards,
    rumors: [],
    socialMemory,
    pendingServiceReplies: [],
    spawnQueue,
    creditDrops: [],
    nextCreditIndex: 0,
    scoreBubbles: [],
    message: prepPotions.length
      ? `${prepPotions[0].name}生效了，今天状态不一样。`
      : preparedCards.length
        ? "布告已贴上，观察客户变化。"
        : "先收集信用星，再购买卡牌。",
    rhythm: undefined,
    wolfBubble: prepPotions[0]?.story || prepGear[0]?.bubble,
    bubbleTtl: prepPotions.length || prepGear.length ? 3.6 : 0,
    howlCooldown: 28,
    boardShake: 0,
    wolfShake: 0
  };
}

function createSpawnQueue(level: LevelContent, weekState?: WeekProcessState): SpawnEntry[] {
  const day = weekState?.day || 1;
  const desiredCount = Math.min(level.visitors.length, day === 1 ? 4 : day === 2 ? 5 : day === 3 ? 5 : 6);
  const metIds = new Set(Object.keys(weekState?.social || {}));
  const visitors = shuffle(level.visitors)
    .sort((a, b) => {
      const aMet = metIds.has(a.id) ? 1 : 0;
      const bMet = metIds.has(b.id) ? 1 : 0;
      if (day <= 2) return aMet - bMet;
      return bMet - aMet || Math.random() - 0.5;
    })
    .slice(0, desiredCount);
  const laneDeck = shuffle([0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2]);
  const baseTimes = day === 1 ? [1, 7, 15, 25] : [1, 5, 12, 20, 30, 40];

  return visitors.map((visitor, index) => {
    const jitter = index === 0 ? 0 : Math.round((Math.random() * 2 - 1) * 1.4 * 10) / 10;
    return {
      id: `day-${day}-wave-${index + 1}-${visitor.id}`,
      visitorId: visitor.id,
      lane: laneDeck[index] ?? Math.floor(Math.random() * 3),
      time: Math.max(1, (baseTimes[index] ?? 30 + index * 7) + jitter)
    };
  });
}

function shuffle<T>(items: T[]): T[] {
  return [...items]
    .map((item) => ({ item, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item);
}

function createAgentMemory(type: VisitorType, rumors: ForestRumor[]): AgentMemory {
  const impact = rumorImpactForVisitor(type, rumors);
  return {
    mood: impact.likeDelta > 2 ? "curious" : impact.biasDelta > 2 ? "tense" : "tense",
    belief: impact.line ? `刚听说：${impact.line}` : type.fact,
    concern: type.line,
    secret: type.secret || secretForVisitor(type),
    caseSummary: type.caseSummary || caseSummaryForVisitor(type),
    relationshipHint: relationshipHint(type),
    trust: clamp(type.initialLike - type.initialBias + 50 + impact.likeDelta - impact.biasDelta),
    heardRumors: impact.lines
  };
}

function rumorImpactForVisitor(type: VisitorType, rumors: ForestRumor[]) {
  const heard = rumors.filter((rumor) => rumor.speakerId !== type.id).slice(-3);
  const relevant = heard.filter((rumor) => !rumor.focus || rumor.focus === type.focus);
  const source = relevant.length ? relevant : heard.slice(-1);
  return {
    biasDelta: source.reduce((sum, rumor) => sum + Math.round(rumor.biasDelta * (rumor.focus === type.focus ? 1 : 0.5)), 0),
    likeDelta: source.reduce((sum, rumor) => sum + Math.round(rumor.likeDelta * (rumor.focus === type.focus ? 1 : 0.5)), 0),
    line: source[source.length - 1]?.line,
    lines: source.map((rumor) => rumor.line),
    heardIds: source.map((rumor) => rumor.id)
  };
}

function caseSummaryForVisitor(type: VisitorType) {
  if (type.caseSummary) return type.caseSummary;
  if (type.story[0]) return `${type.shortName}：${type.story[0]}`.slice(0, 34);
  return `${type.shortName}：${type.line}`.slice(0, 34);
}

function secretForVisitor(type: VisitorType) {
  if (type.secret) return type.secret;
  if (type.id === "rabbit_mom") return "小兔其实喜欢低音睡前故事。";
  if (type.id === "raccoon_shopkeeper") return "他在给伴侣准备纪念日灯。";
  if (type.id === "goat_gardener") return "他猜花束来自狸猫店主。";
  if (type.id === "crow_critic") return "他已经写好尖锐标题。";
  return type.story[type.story.length - 1] || type.fact;
}

function stepGame(game: GameState, level: LevelContent, delta: number): GameState {
  const elapsed = game.elapsed + delta;
  const thoughtCards = [...level.thoughtCards, ...game.customThoughtCards];
  let message = game.message;
  let jobTrust = game.jobTrust;
  let budget = Math.min(99, game.budget + delta * 0.08);
  let tension = Math.min(100, game.tension + delta * 0.08);
  let nextCreditIndex = game.nextCreditIndex;
  let cardUseCounts = game.cardUseCounts;
  let served = game.served;
  let creditDrops = game.creditDrops.map((drop) => ({ ...drop, ttl: drop.ttl - delta })).filter((drop) => drop.ttl > 0);

  while (nextCreditIndex < creditDropPlan.length && creditDropPlan[nextCreditIndex].time <= elapsed) {
    const drop = creditDropPlan[nextCreditIndex];
    creditDrops = [
      ...creditDrops,
      {
        id: `credit-${nextCreditIndex}-${drop.lane}-${drop.col}`,
        lane: drop.lane,
        col: drop.col,
        value: drop.value,
        ttl: 9
      }
    ];
    nextCreditIndex += 1;
  }

  const spawnedEntries = game.spawnQueue.filter((entry) => entry.time <= elapsed && !game.spawnedIds.includes(entry.id));
  const spawnedIds = [...game.spawnedIds, ...spawnedEntries.map((entry) => entry.id)];
  let visitors = [
    ...game.visitors,
    ...spawnedEntries.map<RuntimeVisitor>((entry) => {
      const type = findVisitor(level.visitors, entry.visitorId);
      const storyLines = runtimeStoryLines(type);
      const rumorImpact = rumorImpactForVisitor(type, game.rumors);
      const agentMemory = createAgentMemory(type, game.rumors);
      const socialImpact = game.socialMemory[type.id] || { biasDelta: 0, likeDelta: 0, trust: 35 };
      const dayBias = dayBiasModifier(game.weekDay, socialImpact.trust);
      const dayLine = dayArrivalLine(level, game.weekDay, type, socialImpact.trust);
      return {
        runtimeId: entry.id,
        visitorId: entry.visitorId,
        lane: entry.lane,
        progress: 0,
        bias: clamp(type.initialBias + rumorImpact.biasDelta + socialImpact.biasDelta + dayBias),
        like: clamp(type.initialLike + rumorImpact.likeDelta + socialImpact.likeDelta + Math.round(socialImpact.trust / 12)),
        currentFocus: type.focus,
        needLine: storyLines[0] || type.line,
        currentFact: rumorImpact.line || (socialImpact.trust > 45 ? "昨晚回信有影响" : type.fact),
        serviceWait: 0,
        queueWait: 0,
        pauseRemaining: 0,
        matchCount: 0,
        storyLines,
        storyStep: 0,
        roundScores: [],
        reactionLine: rumorImpact.line ? `听过：${rumorImpact.line}` : dayLine,
        reactionReason: rumorImpact.line ? "森林传闻" : dayLine ? `第${game.weekDay}天心情` : undefined,
        reactionTtl: rumorImpact.line || dayLine ? 4.8 : 0,
        queuedAtCounter: false,
        agentMemory: {
          ...agentMemory,
          trust: clamp(agentMemory.trust + socialImpact.trust - 35),
          belief: socialImpact.trust > 50 ? "昨晚聊过后，我愿意再试一次。" : agentMemory.belief
        },
        heardRumorIds: rumorImpact.heardIds,
        rumorLine: rumorImpact.line,
        handledCards: [],
        handledCardIds: []
      };
    })
  ];

  visitors = visitors.map((visitor) => {
    const type = findVisitor(level.visitors, visitor.visitorId);
    if (visitor.leaving) {
      return tickVisitorTimers(
        {
          ...visitor,
          atCounter: false,
          queuedAtCounter: false,
          pauseRemaining: 0,
          progress: Math.max(0, visitor.progress - type.speed * (visitor.exitScore === undefined ? 1.2 : 2.5) * visitorMoveMultiplier(visitor, game) * delta)
        },
        delta
      );
    }

    if (visitor.atCounter) {
      return tickVisitorTimers(
        {
          ...visitor,
          queuedAtCounter: false,
          patienceLimit: undefined,
          progress: counterProgress,
          queueWait: 0,
          serviceWait: visitor.serviceWait + delta
        },
        delta
      );
    }

    if (visitor.queuedAtCounter) {
      const queueWait = visitor.queueWait + delta;
      return tickVisitorTimers(
        {
          ...visitor,
          queueWait,
          pauseRemaining: 0
        },
        delta
      );
    }

    if (visitor.pauseRemaining > 0) {
      return tickVisitorTimers({ ...visitor, pauseRemaining: Math.max(0, visitor.pauseRemaining - delta) }, delta);
    }

    const previousProgress = visitor.progress;
    let next = {
      ...visitor,
      progress: visitor.progress + type.speed * visitorMoveMultiplier(visitor, game) * delta
    };

    for (const thought of game.placedThoughts) {
      if (thought.lane !== visitor.lane || next.handledCards.includes(thought.instanceId)) continue;
      const trigger = cellTrigger(thought.col);
      if (previousProgress < trigger && next.progress >= trigger) {
        const card = thoughtCards.find((item) => item.id === thought.cardId);
        if (card) {
          const handledBefore = next.handledCards.length;
          next = applyThoughtCard(next, type, card, thought.instanceId, trigger);
          if (next.handledCards.length > handledBefore) cardUseCounts = addUse(cardUseCounts, card.id);
        }
      }
    }

    if (next.progress >= counterProgress) {
      next = {
        ...next,
        progress: counterProgress,
        atCounter: true,
        queuedAtCounter: false,
        serviceWait: 0,
        queueWait: 0,
        reactionLine: "轮到我了吗？",
        reactionReason: type.line,
        reactionTtl: 4.5
      };
      message = level.id === "witch-pharmacy"
        ? `${type.shortName}到问诊台了，按字母回应病情。`
        : `${type.shortName}到柜台了，按字母回应委托。`;
    }

    return tickVisitorTimers(next, delta);
  });

  visitors = applyQueuePatience(applyVisitorSpacing(visitors), level);
  const leavingDone = visitors.filter((visitor) => visitor.leaving && visitor.progress <= 0);
  if (leavingDone.length) {
    served = [
      ...served,
      ...leavingDone.map((visitor) => scoreLeavingVisitor(visitor, findVisitor(level.visitors, visitor.visitorId)))
    ];
    visitors = visitors.filter((visitor) => !(visitor.leaving && visitor.progress <= 0));
    message =
      leavingDone[0]?.exitScore !== undefined
        ? `${findVisitor(level.visitors, leavingDone[0].visitorId).shortName}结束服务，离开柜台。`
        : `${leavingDone[0] ? findVisitor(level.visitors, leavingDone[0].visitorId).shortName : "客户"}等太久，离开了。`;
    jobTrust = clamp(jobTrust - leavingDone.filter((visitor) => visitor.exitScore === undefined).length * 8);
  }
  let rhythm = game.rhythm;
  const activeCounter = counterVisitor(visitors);
  if (!activeCounter) {
    rhythm = undefined;
  } else if (!rhythm || rhythm.visitorRuntimeId !== activeCounter.runtimeId) {
    rhythm = createRhythmChallenge(activeCounter, findVisitor(level.visitors, activeCounter.visitorId));
    message = "客户到柜台了，按下方字母回应。";
  } else if (rhythm.failed) {
    rhythm = { ...rhythm, failTtl: Math.max(0, (rhythm.failTtl || 0) - delta) };
  } else if (rhythm.started) {
    rhythm = { ...rhythm, timeLeft: Math.max(0, rhythm.timeLeft - delta) };
  }

  let howlCooldown = Math.max(0, game.howlCooldown - delta);
  if (elapsed > 35 && howlCooldown <= 0 && tension > 78 && visitors.some((visitor) => !visitor.atCounter && visitor.progress > 54)) {
    visitors = visitors.map((visitor) => (visitor.atCounter ? visitor : { ...visitor, bias: clamp(visitor.bias + 7) }));
    howlCooldown = 30;
    tension = Math.min(100, tension + 8);
    message = `${level.protagonist.shortName}有点紧张，客户更警惕了。`;
  }

  const bubbleTtl = Math.max(0, game.bubbleTtl - delta);

  const nextGame = {
    ...game,
    elapsed,
    timeLeft: Math.max(0, game.dayDuration - elapsed),
    budget,
    jobTrust,
    tension,
    visitors,
    spawnedIds,
    served,
    creditDrops,
    nextCreditIndex,
    cooldowns: tickDown(game.cooldowns, delta),
    cardCooldowns: tickDown(game.cardCooldowns, delta),
    cardUseCounts,
    scoreBubbles: game.scoreBubbles.map((bubble) => ({ ...bubble, ttl: bubble.ttl - delta })).filter((bubble) => bubble.ttl > 0),
    rhythm,
    message,
    wolfBubble: bubbleTtl > 0 ? game.wolfBubble : undefined,
    bubbleTtl,
    howlCooldown,
    boardShake: Math.max(0, game.boardShake - delta),
    wolfShake: Math.max(0, game.wolfShake - delta)
  };

  if (rhythm?.failed && (rhythm.failTtl || 0) <= 0) {
    return resolveRhythmResult(nextGame, level, rhythm, { failed: true, forceFinal: true });
  }

  if (rhythm?.started && rhythm.timeLeft <= 0) {
    return resolveRhythmResult(nextGame, level, rhythm, { failed: true, forceFinal: true });
  }

  return nextGame;
}

function collectVisitorReactionRequests(
  game: GameState,
  level: LevelContent,
  requestedKeys: Set<string>
): PendingVisitorReaction[] {
  const requests: PendingVisitorReaction[] = [];
  const thoughtCards = [...level.thoughtCards, ...game.customThoughtCards];
  for (const visitor of game.visitors) {
    const visitorType = findVisitor(level.visitors, visitor.visitorId);
    for (const instanceId of visitor.handledCards) {
      const key = `${visitor.runtimeId}:${instanceId}`;
      if (requestedKeys.has(key)) continue;
      const placed = game.placedThoughts.find((item) => item.instanceId === instanceId);
      const card = placed ? thoughtCards.find((item) => item.id === placed.cardId) : undefined;
      if (!card) continue;
      requests.push({
        key,
        runtimeId: visitor.runtimeId,
        lane: visitor.lane,
        visitorName: visitorType.name,
        visitorShortName: visitorType.shortName,
        visitorFact: visitor.currentFact,
        visitorLine: visitor.needLine,
        focus: visitor.currentFocus,
        cardId: card.id,
        cardName: card.name,
        cardEffect: card.effectText,
        cardKind: card.kind,
        cardMessage: card.message,
        cardReason: card.aiReason,
        sourceTags: card.sourceTags,
        isMatched: isThoughtMatch(card, visitor.currentFocus)
      });
    }
  }
  return requests;
}

function applyVisitorReaction(
  game: GameState,
  request: PendingVisitorReaction,
  reaction: VisitorReactionResult
): GameState {
  let updated = false;
  const visitors = game.visitors.map((visitor) => {
    if (visitor.runtimeId !== request.runtimeId) return visitor;
    if (visitor.leaving) return visitor;
    updated = true;
    if (visitor.atCounter) {
      return {
        ...visitor,
        bias: clamp(visitor.bias + reaction.biasDelta),
        like: clamp(visitor.like + reaction.likeDelta),
        currentFocus: reaction.nextFocus || visitor.currentFocus,
        currentFact: reaction.reason || visitor.currentFact
      };
    }
    return {
      ...visitor,
      bias: clamp(visitor.bias + reaction.biasDelta),
      like: clamp(visitor.like + reaction.likeDelta),
      currentFocus: reaction.nextFocus || visitor.currentFocus,
      needLine: reaction.needLine || visitor.needLine,
      currentFact: reaction.reason || visitor.currentFact,
      reactionLine: reaction.line,
      reactionReason: reaction.reason,
      reactionTtl: 8
    };
  });
  if (!updated) return game;

  return {
    ...game,
    visitors,
    message: `${request.visitorShortName}：“${reaction.line}” ${reaction.reason}`
  };
}

function applyServiceReply(game: GameState, request: PendingServiceReply, reply: NpcServiceReplyResult): GameState {
  const pendingServiceReplies = game.pendingServiceReplies.filter((item) => item.key !== request.key);
  let updated = false;
  const visitors = game.visitors.map((visitor) => {
    if (visitor.runtimeId !== request.runtimeId) return visitor;
    if (visitor.leaving) {
      updated = true;
      return {
        ...visitor,
        reactionLine: visitor.reactionLine || leavingFeedbackFromRequest(request),
        reactionReason: visitor.reactionReason || "已经离开",
        reactionTtl: Math.max(visitor.reactionTtl, 4.2),
        aiTouched: true,
        aiNote: "对方根据这次服务调整了态度。"
      };
    }
    if (!request.isFinal && visitor.storyStep !== request.storyStep + 1) return visitor;
    updated = true;
    const nextLine = safeServiceNextLine(reply.nextLine, request.nextStoryLine, visitor.needLine);
    const storyLines = visitor.storyLines.map((line, index) => (index === visitor.storyStep ? nextLine : line));
    return {
      ...visitor,
      needLine: nextLine,
      storyLines,
      bias: clamp(visitor.bias + reply.biasDelta),
      like: clamp(visitor.like + reply.likeDelta),
      reactionLine: visitor.reactionLine,
      reactionReason: visitor.reactionReason,
      reactionTtl: Math.max(visitor.reactionTtl, 4.6),
      aiTouched: true,
      aiNote: "对方的下一句话已随服务表现变化。"
    };
  });

  if (!updated && !request.isFinal) return { ...game, pendingServiceReplies };

  return {
    ...game,
    pendingServiceReplies,
    visitors,
    message: `${request.visitorShortName}的态度有了变化。`
  };
}

function collectRumorRequests(game: GameState, level: LevelContent, requestedKeys: Set<string>): PendingRumorRequest[] {
  return game.served
    .filter((served) => served.visitorId && !requestedKeys.has(served.id))
    .map((served) => {
      const type = findVisitor(level.visitors, served.visitorId!);
      return {
        key: served.id,
        visitorId: type.id,
        visitorName: type.name,
        visitorShortName: type.shortName,
        focus: served.focus || type.focus,
        caseSummary: type.caseSummary || caseSummaryForVisitor(type),
        secret: type.secret || secretForVisitor(type),
        score: served.score,
        serviceLabel: served.serviceLabel,
        sharedSecret: served.sharedSecret
      };
    });
}

async function generateSettlementRumors(served: ServedVisitor[], level: LevelContent): Promise<ForestRumor[]> {
  const requests = served
    .filter((item) => item.visitorId)
    .slice(0, 7)
    .map<PendingRumorRequest>((servedVisitor) => {
      const type = findVisitor(level.visitors, servedVisitor.visitorId!);
      return {
        key: servedVisitor.id,
        visitorId: type.id,
        visitorName: type.name,
        visitorShortName: type.shortName,
        focus: servedVisitor.focus || type.focus,
        caseSummary: type.caseSummary || caseSummaryForVisitor(type),
        secret: type.secret || secretForVisitor(type),
        score: servedVisitor.score,
        serviceLabel: servedVisitor.serviceLabel,
        sharedSecret: servedVisitor.sharedSecret
      };
    });

  const results = await Promise.all(requests.map((request) => generateForestRumor(request)));
  return results.map((result, index) => {
    const request = requests[index];
    return {
      id: `settlement-rumor-${request.key}`,
      speakerId: request.visitorId || request.key,
      speakerName: request.visitorShortName,
      line: result.line,
      tone: result.tone,
      focus: result.focus || request.focus,
      biasDelta: result.biasDelta,
      likeDelta: result.likeDelta
    };
  });
}

function applyForestRumor(game: GameState, request: PendingRumorRequest, result: ForestRumorResult): GameState {
  const rumor: ForestRumor = {
    id: `rumor-${request.key}`,
    speakerId: request.visitorId || request.key,
    speakerName: request.visitorShortName,
    line: result.line,
    tone: result.tone,
    focus: result.focus || request.focus,
    biasDelta: result.biasDelta,
    likeDelta: result.likeDelta
  };
  const visitors = game.visitors.map((visitor) => applyRumorToRuntimeVisitor(visitor, rumor));
  return {
    ...game,
    rumors: [...game.rumors.filter((item) => item.id !== rumor.id), rumor].slice(-5),
    visitors,
    message: `队伍里传开了：${rumor.line}`
  };
}

function applyRumorToRuntimeVisitor(visitor: RuntimeVisitor, rumor: ForestRumor): RuntimeVisitor {
  if (visitor.visitorId === rumor.speakerId || visitor.heardRumorIds.includes(rumor.id) || visitor.leaving || visitor.atCounter) return visitor;
  const relevant = !rumor.focus || rumor.focus === visitor.currentFocus;
  const biasDelta = relevant ? rumor.biasDelta : Math.round(rumor.biasDelta / 2);
  const likeDelta = relevant ? rumor.likeDelta : Math.round(rumor.likeDelta / 2);
  const mood = rumor.tone === "support" ? "curious" : rumor.tone === "doubt" ? "tense" : visitor.agentMemory.mood;
  return {
    ...visitor,
    bias: clamp(visitor.bias + biasDelta),
    like: clamp(visitor.like + likeDelta),
    currentFact: rumor.line,
    rumorLine: rumor.line,
    reactionLine: `听过：${rumor.line}`,
    reactionReason: "森林传闻",
    reactionTtl: Math.max(visitor.reactionTtl, 5),
    heardRumorIds: [...visitor.heardRumorIds, rumor.id],
    agentMemory: {
      ...visitor.agentMemory,
      mood,
      heardRumors: [...visitor.agentMemory.heardRumors, rumor.line].slice(-3),
      belief: rumor.tone === "support" ? "也许可以先听听。" : rumor.tone === "doubt" ? "我得更小心确认。" : visitor.agentMemory.belief
    }
  };
}

function safeServiceNextLine(aiLine: string | undefined, plannedLine: string | undefined, currentLine: string) {
  const fallback = plannedLine || currentLine;
  const line = (aiLine || "").trim();
  if (!line) return fallback;
  if (isGenericServiceLine(line)) return fallback;
  if (plannedLine && !sharesStoryKeyword(line, plannedLine)) return plannedLine;
  return line;
}

function isGenericServiceLine(line: string) {
  return [
    "我还在听",
    "我还在听。",
    "你接得很稳。",
    "好，我继续说。",
    "我有点等急了。",
    "你刚刚漏听了。",
    "我先说安全的部分。"
  ].some((item) => line.includes(item.replace("。", "")));
}

function sharesStoryKeyword(line: string, plannedLine: string) {
  const normalized = plannedLine.replace(/[，。！？、,.!?：:]/g, "");
  const keywords = Array.from(new Set(Array.from({ length: Math.max(0, normalized.length - 1) }, (_, index) => normalized.slice(index, index + 2))))
    .filter((term) => !["我想", "请帮", "谢谢", "如果", "可以", "需要", "告诉", "确认", "这次", "一个", "一下"].includes(term));
  return keywords.some((term) => line.includes(term));
}

function leavingFeedbackFromRequest(request: PendingServiceReply) {
  if (request.misses > 0 || request.accuracy < 0.6) return "我先离开一下。";
  if (request.timeUsed > 6.4) return "我等得有点急。";
  return "这次先到这里。";
}

function tickVisitorTimers(visitor: RuntimeVisitor, delta: number): RuntimeVisitor {
  const reactionTtl = Math.max(0, visitor.reactionTtl - delta);
  if (reactionTtl > 0) return { ...visitor, reactionTtl };
  if (!visitor.reactionTtl) return visitor;
  return { ...visitor, reactionLine: undefined, reactionReason: undefined, reactionTtl };
}

function markVisitorLeaving(visitor: RuntimeVisitor, type: VisitorType, queueWait: number): RuntimeVisitor {
  return {
    ...visitor,
    leaving: true,
    atCounter: false,
    queuedAtCounter: false,
    pauseRemaining: 0,
    queueWait,
    reactionLine: "等太久了！",
    reactionReason: `${type.shortName}留下差评`,
    reactionTtl: 4
  };
}

function scoreLeavingVisitor(visitor: RuntimeVisitor, type: VisitorType): ServedVisitor {
  return {
    id: `${visitor.runtimeId}-left`,
    visitorId: visitor.visitorId,
    name: type.name,
    shortName: type.shortName,
    className: type.className,
    focus: visitor.currentFocus,
    personality: type.fact,
    score: visitor.exitScore ?? 12,
    trustDelta: visitor.exitTrustDelta ?? -12,
    waitSeconds: Math.round(visitor.exitScore === undefined ? visitor.queueWait : visitor.serviceWait),
    serviceLabel: visitor.exitServiceLabel || "等太久离开",
    sharedSecret: Boolean(visitor.exitSharedSecret)
  };
}

function applyThoughtCard(
  visitor: RuntimeVisitor,
  type: VisitorType,
  card: ThoughtCard,
  instanceId: string,
  triggerProgress: number
): RuntimeVisitor {
  const focus = visitor.currentFocus || type.focus;
  const matched = isThoughtMatch(card, focus);
  const base = {
    ...visitor,
    progress: triggerProgress,
    pauseRemaining: card.dwellSeconds,
    matchCount: visitor.matchCount + (matched ? 1 : 0),
    reactionLine: card.kind === "bulletin" ? `${type.shortName}阅读中` : `${type.shortName}思考中`,
    reactionReason: card.kind === "bulletin" ? "正在看布告内容" : "正在消化这句话",
    reactionTtl: 3.2,
    handledCards: [...visitor.handledCards, instanceId],
    handledCardIds: [...visitor.handledCardIds, card.id]
  };

  if (card.message && card.targetFocus) {
    const focusMatched = card.targetFocus === focus;
    const kind = card.kind;
    const biasPower = kind === "bulletin" ? 12 : kind === "flyer" ? 7 : 4;
    const likePower = kind === "sms" ? 10 : kind === "flyer" ? 8 : 3;
    const efficiencyPenalty = focus === "efficiency" && kind === "bulletin" ? 5 : 0;
    return {
      ...base,
      bias: clamp(base.bias - biasPower - (focusMatched ? 6 : 0)),
      like: clamp(base.like + likePower + (focusMatched ? 4 : 0) - efficiencyPenalty),
      currentFocus: focusMatched && kind !== "bulletin" ? "comfort" : focus,
      needLine: focusMatched ? generatedNeedLine(card.targetFocus) : base.needLine
    };
  }

  if (card.id === "early_sms") {
    return {
      ...base,
      bias: clamp(base.bias - (focus === "efficiency" ? 4 : 1)),
      like: clamp(base.like + 10 + (focus === "comfort" || focus === "efficiency" ? 6 : 0))
    };
  }

  if (card.id === "gift_basket") {
    return {
      ...base,
      bias: clamp(base.bias - (focus === "appearance" ? 5 : 0)),
      like: clamp(base.like + 15 + (focus === "appearance" || focus === "comfort" ? 7 : 0) - (focus === "efficiency" ? 5 : 0))
    };
  }

  if (card.id === "bulletin_board") {
    return {
      ...base,
      bias: clamp(base.bias - 18 - (focus === "evidence" ? 10 : 0)),
      like: clamp(base.like + (focus === "evidence" ? 4 : 0) - (focus === "efficiency" ? 8 : 0))
    };
  }

  return base;
}

function visitorMoveMultiplier(visitor: RuntimeVisitor, game: GameState) {
  const wave = Number(visitor.runtimeId.match(/wave-(\d+)-/)?.[1] || 99);
  const openingBoost = wave === 1 ? 2.45 : wave === 2 ? 2.05 : wave === 3 ? 1.45 : 1;
  const servedBoost = game.served.length >= 2 ? 1.65 : game.served.length >= 1 ? 1.45 : 1;
  const waitingBoost = game.rhythm?.started ? 1.15 : 1;
  return Math.max(openingBoost, servedBoost) * waitingBoost;
}

function runtimeStoryLines(type: VisitorType) {
  const source = type.story.length ? type.story : [type.line, "谢谢你听我说。"];
  const maxRounds =
    type.id === "badger_inspector" || type.id === "mole_technician"
      ? 1
      : type.focus === "efficiency"
        ? 2
      : type.id === "raccoon_shopkeeper" || type.id === "goat_gardener" || type.id === "rabbit_mom"
        ? 3
        : 2;
  return source.slice(0, Math.max(1, Math.min(maxRounds, source.length)));
}

function createRhythmChallenge(visitor: RuntimeVisitor, type: VisitorType): RhythmChallenge {
  const lettersByFocus: Record<FocusKey, string> = {
    appearance: "asdfjkl",
    voice: "asdjkl",
    efficiency: "qwerasd",
    evidence: "jkliasd",
    comfort: "asdfghj"
  };
  const letters = lettersByFocus[visitor.currentFocus || type.focus].split("");
  const length = 5;
  const sequence = Array.from({ length }, (_, index) => letters[(index + Math.floor(Math.random() * letters.length)) % letters.length]);
  return {
    visitorRuntimeId: visitor.runtimeId,
    sequence,
    index: 0,
    hits: 0,
    misses: 0,
    timeLeft: 7,
    totalTime: 7,
    started: false,
    preference: rhythmPreference(type, visitor)
  };
}

function rhythmPreference(type: VisitorType, visitor: RuntimeVisitor): RhythmChallenge["preference"] {
  if (visitor.currentFocus === "efficiency") return "speedy";
  if (visitor.currentFocus === "evidence") return "strict";
  if (visitor.currentFocus === "comfort" || type.shortName.includes("兔")) return "lenient";
  return Math.random() > 0.5 ? "steady" : "strict";
}

function createServiceReplyRequest(
  visitor: RuntimeVisitor,
  type: VisitorType,
  rhythm: RhythmChallenge,
  result: {
    accuracy: number;
    misses: number;
    serviceQuality: number;
    nextStoryStep: number;
    isFinal: boolean;
  }
): PendingServiceReply {
  const timeLeft = Math.max(0, rhythm.timeLeft);
  const timeUsed = Math.max(0, rhythm.totalTime - timeLeft);
  return {
    key: `${visitor.runtimeId}:story-${visitor.storyStep}:h${rhythm.hits}:m${result.misses}:f${result.isFinal ? 1 : 0}`,
    runtimeId: visitor.runtimeId,
    lane: visitor.lane,
    visitorId: visitor.visitorId,
    visitorName: type.name,
    visitorShortName: type.shortName,
    visitorFact: type.fact,
    focus: visitor.currentFocus,
    storyLine: visitor.needLine,
    nextStoryLine: visitor.storyLines[result.nextStoryStep],
    storyStep: visitor.storyStep,
    totalStorySteps: visitor.storyLines.length,
    accuracy: result.accuracy,
    misses: result.misses,
    timeUsed,
    timeLeft,
    queueWait: visitor.atCounter ? 0 : visitor.queueWait,
    serviceQuality: result.serviceQuality,
    isFinal: result.isFinal,
    relationshipHint: relationshipHint(type),
    agentMemory: visitor.agentMemory,
    heardRumors: visitor.agentMemory.heardRumors
  };
}

function relationshipHint(type: VisitorType) {
  if (type.id === "raccoon_shopkeeper" || type.id === "goat_gardener") {
    return "狸猫店主和山羊园丁分别为结婚纪念日准备惊喜，双方都想保密。";
  }
  if (type.id === "rabbit_mom") return "兔妈妈想给小兔准备生日礼物，但担心孩子害怕狼。";
  return "";
}

function resolveRhythmResult(
  game: GameState,
  level: LevelContent,
  rhythm: RhythmChallenge,
  options: { failed?: boolean; forceFinal?: boolean } = {}
): GameState {
  const target = game.visitors.find((visitor) => visitor.runtimeId === rhythm.visitorRuntimeId);
  if (!target) return { ...game, rhythm: undefined };
  const type = findVisitor(level.visitors, target.visitorId);
  const remainingMisses = Math.max(0, rhythm.sequence.length - rhythm.index);
  const totalMisses = options.failed ? rhythm.misses : rhythm.misses + remainingMisses;
  const accuracy = rhythm.hits / rhythm.sequence.length;
  const waitPenalty = Math.max(0, target.serviceWait - 4) * 1.2;
  const preferenceBonus = rhythmPreferenceBonus(rhythm, accuracy);
  const heartOpenBonus = rhythm.misses === 0 && accuracy >= 1 ? 8 : accuracy >= 0.8 ? 3 : 0;
  const serviceQuality = Math.max(-18, Math.min(42, Math.round(accuracy * 52 - totalMisses * 5 - waitPenalty + preferenceBonus)));
  const serviceLabel = `节奏${Math.round(accuracy * 100)}%`;
  const nextRoundScores = [...target.roundScores, serviceQuality];
  const nextStoryStep = target.storyStep + 1;
  const isFinal = options.forceFinal || nextStoryStep >= target.storyLines.length;
  const pendingReply = createServiceReplyRequest(target, type, rhythm, {
    accuracy,
    misses: totalMisses,
    serviceQuality,
    nextStoryStep,
    isFinal
  });
  if (!isFinal) {
    const nextLine = target.storyLines[nextStoryStep];
    const roundLike = (accuracy >= 0.8 ? 4 : accuracy >= 0.55 ? 2 : 0) + heartOpenBonus;
    const roundBias = (accuracy >= 0.8 ? -3 : accuracy >= 0.55 ? -1 : 2) - Math.round(heartOpenBonus / 3);
    return {
      ...game,
      rhythm: undefined,
      pendingServiceReplies: [...game.pendingServiceReplies, pendingReply],
      visitors: game.visitors.map((visitor) =>
        visitor.runtimeId === target.runtimeId
          ? {
              ...visitor,
              storyStep: nextStoryStep,
              roundScores: nextRoundScores,
              needLine: nextLine,
              bias: clamp(visitor.bias + roundBias),
              like: clamp(visitor.like + roundLike),
              reactionLine: nextLine,
              reactionReason: `${type.shortName}继续说明`,
              reactionTtl: 5.2,
              aiTouched: false,
              aiNote: undefined,
              serviceWait: 0
            }
          : visitor
      ),
      message: `${type.shortName}继续说：${nextLine}`
    };
  }
  const averageRoundQuality = Math.round(nextRoundScores.reduce((sum, value) => sum + value, 0) / nextRoundScores.length);
  const servedVisitor: RuntimeVisitor = {
    ...target,
    serviceQuality: averageRoundQuality,
    serviceLabel,
    roundScores: nextRoundScores,
    bias: clamp(target.bias - Math.max(0, Math.round(averageRoundQuality * 0.18)) - Math.round(heartOpenBonus / 3)),
    like: clamp(target.like + Math.max(0, Math.round(averageRoundQuality * 0.28)) + heartOpenBonus)
  };
  const score = calculateVisitorScore(servedVisitor, type, game.wolfStats, game.equippedCounts, level);
  const trustDelta = Math.max(-12, Math.min(14, Math.round((score - 58) / 5)));
  const line = options.failed
    ? leavingFeedbackLine(type, score, accuracy, rhythm.hits, rhythm.sequence.length, level)
    : accuracy >= 0.86
      ? level.id === "witch-pharmacy" ? "问诊很稳。" : "接待很稳。"
      : accuracy >= 0.58 ? "还能再练。" : "我没被接住。";
  const sharedSecret = !options.failed && nextStoryStep >= target.storyLines.length;
  const leavingVisitor: RuntimeVisitor = {
    ...servedVisitor,
    leaving: true,
    atCounter: false,
    queuedAtCounter: false,
    pauseRemaining: 0,
    progress: counterProgress,
    reactionLine: line,
    reactionReason: options.failed ? "按错后离开" : "结束服务",
    reactionTtl: 5,
    exitScore: score,
    exitTrustDelta: trustDelta,
    exitServiceLabel: options.failed ? `中断${Math.round(accuracy * 100)}%` : serviceLabel,
    exitSharedSecret: sharedSecret
  };

  if (options.failed) {
    return {
      ...game,
      rhythm: undefined,
      pendingServiceReplies: [...game.pendingServiceReplies, pendingReply],
      visitors: game.visitors.map((visitor) => (visitor.runtimeId === target.runtimeId ? leavingVisitor : visitor)),
      budget: Math.min(99, game.budget + Math.max(1, trustDelta + 5)),
      jobTrust: clamp(game.jobTrust + trustDelta),
      tension: Math.max(0, game.tension + (score >= 70 ? -4 : 8)),
      scoreBubbles: [
        ...game.scoreBubbles,
        {
          id: `${target.runtimeId}-score`,
          lane: target.lane,
          score,
          trustDelta,
          matchLabel: `${rhythm.hits}/${rhythm.sequence.length}`,
          ttl: 3
        }
      ],
      wolfBubble: score >= 70 ? "差一点也接住了。" : "我记住这个错。",
      bubbleTtl: 3.2,
      message: `${type.shortName}：${line} ${score}分。`
    };
  }

  return {
    ...game,
    rhythm: undefined,
    pendingServiceReplies: [...game.pendingServiceReplies, pendingReply],
    visitors: game.visitors.filter((visitor) => visitor.runtimeId !== target.runtimeId),
    served: [
      ...game.served,
      {
        id: target.runtimeId,
        visitorId: target.visitorId,
        name: type.name,
        shortName: type.shortName,
        className: type.className,
        focus: servedVisitor.currentFocus,
        personality: type.fact,
        score,
        trustDelta,
        waitSeconds: Math.round(target.serviceWait),
        serviceLabel,
        sharedSecret: true
      }
    ],
    budget: Math.min(99, game.budget + Math.max(3, trustDelta + 7)),
    jobTrust: clamp(game.jobTrust + trustDelta),
    tension: Math.max(0, game.tension + (score >= 70 ? -8 : 10)),
    scoreBubbles: [
      ...game.scoreBubbles,
      {
          id: `${target.runtimeId}-score`,
          lane: target.lane,
          score,
          trustDelta,
          matchLabel: heartOpenBonus ? `心门+${heartOpenBonus}` : rhythm.preference === "strict" ? "严评" : rhythm.preference === "speedy" ? "速度" : undefined,
          ttl: 3
        }
      ],
    wolfBubble: score >= 70 ? "我接住了。" : "我会再练。",
    bubbleTtl: 3.2,
    message: `${type.shortName}：${line} ${score}分。`
  };
}

function rhythmPreferenceBonus(rhythm: RhythmChallenge, accuracy: number) {
  if (rhythm.preference === "strict") return accuracy >= 0.9 ? 6 : -8;
  if (rhythm.preference === "lenient") return 6;
  if (rhythm.preference === "speedy") return rhythm.timeLeft > 2.2 ? 7 : -4;
  return rhythm.misses === 0 ? 4 : 0;
}

function leavingFeedbackLine(type: VisitorType, score: number, accuracy: number, hits: number, total: number, level: LevelContent) {
  const pharmacy = level.id === "witch-pharmacy";
  if (score >= 75) return hits >= total ? "这次我放心多了。" : "刚才听清不少了。";
  if (accuracy >= 0.6) return type.focus === "efficiency" ? (pharmacy ? "我先去旁边等药。" : "我得赶路，晚点再试。") : "我还想再想想。";
  if (type.focus === "comfort") return "我有点更紧张了。";
  if (type.focus === "evidence") return pharmacy ? "配方还没听清。" : "证据还没听清。";
  if (type.focus === "voice") return pharmacy ? "我先不取药了。" : "我先到这里。";
  return "我先离开一下。";
}

function counterVisitor(visitors: RuntimeVisitor[]) {
  return visitors
    .filter((visitor) => visitor.atCounter && !visitor.queuedAtCounter && !visitor.leaving)
    .sort((a, b) => b.serviceWait - a.serviceWait)[0];
}

function applyVisitorSpacing(visitors: RuntimeVisitor[]) {
  const counter = counterVisitor(visitors);
  const promoted = !counter
    ? visitors
        .filter((visitor) => visitor.queuedAtCounter && !visitor.leaving)
        .sort((a, b) => b.queueWait - a.queueWait || b.progress - a.progress)[0]
    : undefined;
  const counterId = counter?.runtimeId || promoted?.runtimeId;
  const byLane = new Map<number, RuntimeVisitor[]>();
  for (const visitor of visitors) {
    if (visitor.leaving) continue;
    byLane.set(visitor.lane, [...(byLane.get(visitor.lane) || []), visitor]);
  }

  const next = new Map<string, RuntimeVisitor>();
  for (const laneVisitors of byLane.values()) {
    laneVisitors
      .sort((a, b) => b.progress - a.progress || b.queueWait - a.queueWait)
      .forEach((visitor, index, laneQueue) => {
        const front = laneQueue[index - 1];
        const frontProgress = front ? next.get(front.runtimeId)?.progress ?? front.progress : undefined;
        const queueStop = frontProgress === undefined ? counterProgress - queueGap : Math.max(0, frontProgress - queueGap);
        const isCounter = visitor.runtimeId === counterId;
        const isPromoted = promoted?.runtimeId === visitor.runtimeId;
        const reachedQueueStop = Boolean(counterId) && visitor.progress >= queueStop;
        const shouldQueue = !isCounter && (visitor.atCounter || visitor.queuedAtCounter || reachedQueueStop);
        const progress = isCounter ? counterProgress : shouldQueue ? queueStop : frontProgress === undefined ? visitor.progress : Math.min(visitor.progress, queueStop);
        next.set(visitor.runtimeId, {
          ...visitor,
          atCounter: isCounter,
          queuedAtCounter: shouldQueue,
          progress,
          reactionLine: isCounter ? (isPromoted ? "轮到我了吗？" : visitor.reactionLine || "轮到我了吗？") : shouldQueue ? "排队中..." : visitor.reactionLine,
          reactionReason: isCounter ? (isPromoted ? "轮到柜台了" : visitor.reactionReason) : shouldQueue ? "柜台一次接一位" : visitor.reactionReason,
          reactionTtl: isCounter ? Math.max(visitor.reactionTtl, isPromoted ? 3.2 : 0) : shouldQueue ? Math.max(visitor.reactionTtl, 2.8) : visitor.reactionTtl
        });
      });
  }

  return visitors.map((visitor) => next.get(visitor.runtimeId) || visitor);
}

function applyQueuePatience(visitors: RuntimeVisitor[], level: LevelContent) {
  const queued = visitors
    .filter((visitor) => visitor.queuedAtCounter && !visitor.leaving)
    .sort((a, b) => b.progress - a.progress || b.queueWait - a.queueWait);
  const limits = new Map(queued.map((visitor, index) => [visitor.runtimeId, baseQueuePatience + index * queuePatienceStep]));

  return visitors.map((visitor) => {
    if (visitor.leaving) return visitor;
    if (!visitor.queuedAtCounter) return { ...visitor, patienceLimit: undefined };
    const patienceLimit = limits.get(visitor.runtimeId) || 40;
    if (visitor.queueWait >= patienceLimit) {
      return markVisitorLeaving({ ...visitor, patienceLimit }, findVisitor(level.visitors, visitor.visitorId), visitor.queueWait);
    }
    return { ...visitor, patienceLimit };
  });
}

function visibleSpeakerId(visitors: RuntimeVisitor[]) {
  return (
    counterVisitor(visitors)?.runtimeId ||
    [...visitors].sort((a, b) => b.progress - a.progress || b.serviceWait - a.serviceWait)[0]?.runtimeId
  );
}

function calculateServiceQuality(focus: FocusKey, draft: ServiceDraft, waitSeconds: number) {
  let quality = 8;
  quality += serviceToneMatches(focus, draft.tone) ? 12 : 3;
  quality += serviceActionMatches(focus, draft.action) ? 10 : 2;
  quality += serviceCategoryMatches(focus, draft.category) ? 5 : 0;
  quality -= Math.max(0, waitSeconds - 5) * 1.4;
  return Math.max(-12, Math.min(30, Math.round(quality)));
}

function serviceMatchCount(focus: FocusKey, draft: ServiceDraft) {
  return (serviceToneMatches(focus, draft.tone) ? 1 : 0) + (serviceActionMatches(focus, draft.action) ? 1 : 0);
}

function serviceToneMatches(focus: FocusKey, tone: ServiceDraft["tone"]) {
  const matches: Record<FocusKey, Array<ServiceDraft["tone"]>> = {
    appearance: ["comfort"],
    voice: ["soft"],
    efficiency: ["quick"],
    evidence: ["evidence"],
    comfort: ["comfort", "soft"]
  };
  return matches[focus].includes(tone);
}

function serviceActionMatches(focus: FocusKey, action: ServiceDraft["action"]) {
  const matches: Record<FocusKey, Array<ServiceDraft["action"]>> = {
    appearance: ["record", "transfer"],
    voice: ["transfer", "record"],
    efficiency: ["callback", "guide"],
    evidence: ["guide", "record"],
    comfort: ["record", "callback"]
  };
  return matches[focus].includes(action);
}

function serviceCategoryMatches(focus: FocusKey, category: ServiceDraft["category"]) {
  if (focus === "efficiency") return category === "urgent";
  if (focus === "evidence") return category === "complaint";
  return category === "question" || category === "complaint";
}

function describeService(draft: ServiceDraft) {
  const tones: Record<ServiceDraft["tone"], string> = {
    comfort: "安抚",
    evidence: "证据",
    quick: "简短",
    soft: "轻声"
  };
  const actions: Record<ServiceDraft["action"], string> = {
    record: "记录",
    guide: "流程",
    callback: "回执",
    transfer: "转接"
  };
  return `${tones[draft.tone]}${actions[draft.action]}`;
}

function serviceWolfLine(draft: ServiceDraft, score: number) {
  if (score >= 82) return "我接住这个需求。";
  if (draft.tone === "soft") return "我轻一点说。";
  if (draft.tone === "quick") return "我说重点。";
  if (draft.tone === "evidence") return "我给出依据。";
  return "我先好好听。";
}

function scoreUnservedVisitors(game: GameState, level: LevelContent): ServedVisitor[] {
  return game.visitors.map((visitor) => {
    const type = findVisitor(level.visitors, visitor.visitorId);
    const serviceQuality = visitor.atCounter ? -10 - Math.max(0, Math.round(visitor.serviceWait - 4)) : -18;
    const pendingVisitor: RuntimeVisitor = {
      ...visitor,
      serviceQuality,
      serviceLabel: visitor.atCounter ? "等待过久" : "未接待"
    };
    const score = Math.max(5, Math.min(48, calculateVisitorScore(pendingVisitor, type, game.wolfStats, game.equippedCounts, level)));
    const trustDelta = Math.max(-12, Math.min(0, Math.round((score - 60) / 5)));
    return {
      id: visitor.runtimeId,
      visitorId: visitor.visitorId,
      name: type.name,
      shortName: type.shortName,
      className: type.className,
      focus: visitor.currentFocus,
      personality: type.fact,
      score,
      trustDelta,
      waitSeconds: Math.round(visitor.serviceWait),
      serviceLabel: pendingVisitor.serviceLabel,
      sharedSecret: false
    };
  });
}

function calculateVisitorScore(
  visitor: RuntimeVisitor,
  type: VisitorType,
  stats: WolfStats,
  equippedCounts: Record<string, number>,
  level: LevelContent
) {
  const focus = visitor.currentFocus || type.focus;
  const focusStat: Record<FocusKey, number> = {
    appearance: stats.appearanceAffinity,
    voice: stats.voiceWarmth,
    efficiency: stats.professionalism,
    evidence: stats.professionalism,
    comfort: Math.round((stats.appearanceAffinity + stats.voiceWarmth) / 2)
  };

  let score = 50 + visitor.like * 0.55 - visitor.bias * 0.45 + focusStat[focus] * 0.28;
  score += visitor.serviceQuality || 0;
  score -= Math.max(0, (visitor.serviceWait || 0) - 6) * 1.2;

  if (equippedCounts[level.uniformEquipmentId] || equippedCounts.suit_navy) {
    score += focus === "appearance" || focus === "evidence" ? 5 : 3;
  }
  if (Object.keys(equippedCounts).some((id) => id.startsWith("outfit-"))) {
    score += 3;
  }

  if (focus === "appearance") {
    score += equippedCounts.round_glasses ? 10 : 0;
    score += equippedCounts.warm_scarf ? 12 : 0;
    score += equippedCounts.polite_bowtie ? 7 : 0;
    score += visitor.handledCardIds.includes("gift_basket") ? 8 : 0;
  }
  if (focus === "voice") {
    score += equippedCounts.headset ? 8 : 0;
    score += equippedCounts.soft_voice ? 12 : 0;
    score += equippedCounts.warm_scarf ? 4 : 0;
  }
  if (focus === "efficiency") {
    score += equippedCounts.quick_notebook ? 12 : 0;
    score += visitor.handledCardIds.includes("early_sms") ? 12 : 0;
    score -= visitor.handledCardIds.includes("bulletin_board") ? 8 : 0;
  }
  if (focus === "evidence") {
    score += equippedCounts.service_badge ? 14 : 0;
    score += equippedCounts.quick_notebook ? 8 : 0;
    score += equippedCounts.polite_bowtie ? 5 : 0;
    score += visitor.handledCardIds.includes("bulletin_board") ? 14 : 0;
  }
  if (focus === "comfort") {
    score += equippedCounts.warm_scarf ? 10 : 0;
    score += equippedCounts.soft_voice ? 6 : 0;
    score += visitor.handledCardIds.includes("early_sms") ? 6 : 0;
    score += visitor.handledCardIds.includes("gift_basket") ? 10 : 0;
  }

  return Math.max(5, Math.min(100, Math.round(score)));
}

function isThoughtMatch(card: ThoughtCard, focus: FocusKey) {
  if (card.targetFocus === focus) return true;
  const matches: Record<string, FocusKey[]> = {
    early_sms: ["efficiency", "comfort"],
    gift_basket: ["appearance", "comfort"],
    bulletin_board: ["evidence"]
  };
  return Boolean(matches[card.id]?.includes(focus));
}

function equipmentMatchCount(focus: FocusKey, equippedCounts: Record<string, number>) {
  const active = (id: string) => (equippedCounts[id] || 0) > 0;
  const customOutfit = Object.keys(equippedCounts).some((id) => id.startsWith("outfit-"));
  const outfit = active("suit_navy") || active("pharmacist_coat") || customOutfit;
  if (focus === "appearance") {
    return (active("round_glasses") ? 1 : 0) + (active("warm_scarf") ? 1 : 0) + (active("polite_bowtie") ? 1 : 0) + (outfit ? 1 : 0);
  }
  if (focus === "voice") return (active("headset") ? 1 : 0) + (active("soft_voice") ? 1 : 0);
  if (focus === "efficiency") return (active("headset") ? 1 : 0) + (active("quick_notebook") ? 1 : 0);
  if (focus === "evidence") {
    return (active("service_badge") ? 1 : 0) + (active("quick_notebook") ? 1 : 0) + (active("polite_bowtie") ? 1 : 0) + (outfit ? 1 : 0);
  }
  if (focus === "comfort") return (active("warm_scarf") ? 1 : 0) + (active("soft_voice") ? 1 : 0);
  return 0;
}

function generatedNeedLine(focus: FocusKey) {
  if (focus === "appearance") return "确认不会吓孩子";
  if (focus === "voice") return "请轻声说明";
  if (focus === "efficiency") return "三句话给方案";
  if (focus === "evidence") return "拿出流程证据";
  return "先安抚情绪";
}

function applyWolfEffects(stats: WolfStats, effects: Partial<WolfStats>) {
  return clampWolfStats(
    Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, value + (effects[key as keyof WolfStats] || 0)])) as WolfStats
  );
}

function clampWolfStats(stats: WolfStats): WolfStats {
  return {
    appearanceAffinity: clamp(stats.appearanceAffinity),
    voiceWarmth: clamp(stats.voiceWarmth),
    professionalism: clamp(stats.professionalism)
  };
}

function bestCardName(
  cardUseCounts: Record<string, number>,
  level: LevelContent,
  preparedCards: ThoughtCard[] = [],
  customOutfits: EquipmentCard[] = []
) {
  const [id] = Object.entries(cardUseCounts).sort((a, b) => b[1] - a[1])[0] || [];
  return [...level.thoughtCards, ...level.equipmentCards, ...preparedCards, ...customOutfits].find((card) => card.id === id)?.name || "";
}

function prepCostForGear(id: string, equipmentCards: EquipmentCard[]) {
  return equipmentCards.find((card) => card.id === id)?.prepCost ?? prepGearCosts[id] ?? 6;
}

function addUse(counts: Record<string, number>, id: string) {
  return { ...counts, [id]: (counts[id] || 0) + 1 };
}

function tickDown(values: Record<string, number>, delta: number) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Math.max(0, value - delta)]));
}

function scoreToStars(score: number) {
  if (score >= 85) return 3;
  if (score >= 65) return 2;
  if (score >= 55) return 1;
  return 0;
}

function serviceDraftForReply(kind: WolfReplyKind): ServiceDraft {
  if (kind === "evidence") return { category: "complaint", tone: "evidence", action: "guide" };
  if (kind === "quick") return { category: "urgent", tone: "quick", action: "guide" };
  if (kind === "soft") return { category: "question", tone: "soft", action: "transfer" };
  return { category: "question", tone: "comfort", action: "record" };
}

function interventionMatches(focus: FocusKey, kind: WolfReplyKind) {
  if (focus === "appearance" || focus === "comfort") return kind === "comfort";
  if (focus === "voice") return kind === "soft";
  if (focus === "efficiency") return kind === "quick";
  if (focus === "evidence") return kind === "evidence";
  return false;
}

function interventionPositiveLine(kind: WolfReplyKind, type: VisitorType) {
  if (kind === "comfort") return `${type.shortName}点点头。`;
  if (kind === "evidence") return "证据说清了。";
  if (kind === "quick") return "重点接住了。";
  return "声音放轻了。";
}

function interventionMissLine(kind: WolfReplyKind, type: VisitorType) {
  if (kind === "quick" && type.focus !== "efficiency") return "有点太急了。";
  if (kind === "evidence" && type.focus === "comfort") return "先别讲道理。";
  if (kind === "soft" && type.focus === "efficiency") return "说得太慢了。";
  return "还没接到重点。";
}

function inferOutfitName(prompt: string, fallback: string) {
  const clean = prompt.trim().replace(/[，。,.!！?？]/g, "").slice(0, 15);
  if (!clean) return fallback || "新衣服";
  return clean || fallback || "定制衣服";
}

function customOutfitVisualClass(placement?: EquipmentCard["customPlacement"]) {
  return `gear-custom-generated gear-custom-position-${placement || "torso"}`;
}

function readCollection() {
  try {
    return JSON.parse(window.sessionStorage.getItem(collectionStorageKey) || "[]") as string[];
  } catch {
    return [];
  }
}

function saveCollection(ids: string[]) {
  window.sessionStorage.setItem(collectionStorageKey, JSON.stringify(ids));
  document.cookie = `${collectionStorageKey}=${encodeURIComponent(JSON.stringify(ids))}; path=/; max-age=86400`;
}

function mergeUnlockedVisitors(current: string[], incoming: string[]) {
  return [...new Set([...current, ...incoming])];
}

function bestStarsStorageKey(levelId: string) {
  return `${bestStarsStoragePrefix}${levelId}`;
}

function readBestStars(levelId: string) {
  const key = bestStarsStorageKey(levelId);
  const sessionValue = Number(window.sessionStorage.getItem(key));
  if (Number.isFinite(sessionValue) && sessionValue >= 0) return Math.max(0, Math.min(3, Math.round(sessionValue)));
  const cookieMatch = document.cookie.match(new RegExp(`${key}=([^;]+)`));
  const cookieValue = Number(cookieMatch ? decodeURIComponent(cookieMatch[1]) : 0);
  return Number.isFinite(cookieValue) ? Math.max(0, Math.min(3, Math.round(cookieValue))) : 0;
}

function readBestStarsByLevel(levels: LevelContent[]) {
  return Object.fromEntries(levels.map((level) => [level.id, readBestStars(level.id)]));
}

function saveBestStars(levelId: string, stars: number) {
  const key = bestStarsStorageKey(levelId);
  const next = Math.max(readBestStars(levelId), Math.max(0, Math.min(3, Math.round(stars))));
  window.sessionStorage.setItem(key, String(next));
  document.cookie = `${key}=${next}; path=/; max-age=86400; SameSite=Lax`;
  return next;
}

function saveResultCookie(summary: ResultSummary) {
  const record = {
    averageScore: summary.averageScore,
    stars: summary.stars,
    servedCount: summary.served.length,
    savedAt: new Date().toISOString()
  };
  const encoded = encodeURIComponent(JSON.stringify(record));
  document.cookie = `villain_reemployment_last=${encoded}; path=/; max-age=86400; SameSite=Lax`;
  window.sessionStorage.setItem("villain_reemployment_last", JSON.stringify(record));
}

function cellTrigger(col: number) {
  return 12 + (boardCols - 1 - col) * 16;
}

function findVisitor(visitors: VisitorType[], id: string) {
  return visitors.find((visitor) => visitor.id === id)!;
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
