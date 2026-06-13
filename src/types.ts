export type FocusKey = "appearance" | "voice" | "efficiency" | "evidence" | "comfort";
export type InfoKind = "bulletin" | "flyer" | "sms";
export type WolfReplyKind = "comfort" | "evidence" | "quick" | "soft";
export type ServiceCategory = "complaint" | "question" | "urgent";
export type ServiceTone = "comfort" | "evidence" | "quick" | "soft";
export type ServiceAction = "record" | "guide" | "callback" | "transfer";
export type OutfitPlacement = "head" | "face" | "ears" | "neck" | "torso" | "legs" | "feet" | "hand";
export type AgentMood = "tense" | "curious" | "softened" | "angry" | "trusting";
export type RumorTone = "support" | "doubt" | "neutral";
export type ProtagonistKey = "wolf" | "witch";
export type PhoneOwnerKey = ProtagonistKey;

export type WolfStats = {
  appearanceAffinity: number;
  voiceWarmth: number;
  professionalism: number;
};

export type VisitorType = {
  id: string;
  name: string;
  shortName: string;
  className: string;
  initialBias: number;
  initialLike: number;
  speed: number;
  patience: number;
  focus: FocusKey;
  line: string;
  fact: string;
  story: string[];
  caseSummary?: string;
  secret?: string;
  relationships?: string[];
  imagePrompt: string;
};

export type AgentMemory = {
  mood: AgentMood;
  belief: string;
  concern: string;
  secret: string;
  caseSummary: string;
  relationshipHint?: string;
  trust: number;
  heardRumors: string[];
};

export type ForestRumor = {
  id: string;
  speakerId: string;
  speakerName: string;
  line: string;
  tone: RumorTone;
  focus?: FocusKey;
  biasDelta: number;
  likeDelta: number;
};

export type MagicPotion = {
  id: string;
  name: string;
  story: string;
  effectText: string;
  cost: number;
  color: "green" | "blue" | "gold" | "pink" | "purple";
  effects: Partial<WolfStats>;
};

export type PreparedInfoCard = ThoughtCard & {
  prepCost: number;
  kind: InfoKind;
  lane: number;
  col: number;
  message: string;
  aiReason: string;
  targetFocus: FocusKey;
  sourceTags: string[];
};

export type SpawnEntry = {
  id: string;
  visitorId: string;
  lane: number;
  time: number;
};

export type ThoughtCard = {
  id: string;
  type: "thought";
  name: string;
  icon: string;
  cost: number;
  cooldown: number;
  dwellSeconds: number;
  effectText: string;
  imagePrompt: string;
  kind?: InfoKind | "gift";
  message?: string;
  aiReason?: string;
  targetFocus?: FocusKey;
  sourceTags?: string[];
};

export type EquipmentCard = {
  id: string;
  type: "equipment";
  name: string;
  icon: string;
  cost: number;
  cooldown: number;
  effectText: string;
  bubble: string;
  visualClass: string;
  maxStacks: number;
  effects: Partial<WolfStats>;
  imagePrompt: string;
  prepCost?: number;
  aiReason?: string;
  outfitPrompt?: string;
  likeBonus?: number;
  isCustom?: boolean;
  customImageUrl?: string;
  customPlacement?: OutfitPlacement;
};

export type GameCard = ThoughtCard | EquipmentCard;

export type ToolItem = {
  id: "tea" | "dissolver";
  name: string;
  icon: string;
  cooldown: number;
  effectText: string;
  imagePrompt: string;
};

export type LevelContent = {
  id: string;
  chapter: string;
  title: string;
  subtitle: string;
  role: string;
  duration: number;
  prepBudget: number;
  uniformEquipmentId: string;
  protagonist: {
    key: ProtagonistKey;
    name: string;
    shortName: string;
    jobTitle: string;
    panelTitle: string;
    trialStatus: string;
    workwearItemName: string;
    workwearItemSprite: string;
    casualSprite: string;
    workSprite: string;
    hiredSprite: string;
    offerLabel: string;
  };
  levelCard: {
    tag: string;
    title: string;
    description: string;
    practice: string;
    archiveNote: string;
  };
  boardCopy: {
    title: string;
    idleHint: string;
    counterTitle: string;
    resultGroupTitle: string;
  };
  prepCopy: {
    headline: string;
    description: string;
    problemTitle: string;
    potionTitle: string;
    potionHelp: string;
    potionDrinkLabel: string;
    fixedOutfitLabel: string;
    fixedOutfitText: string;
    startButton: string;
    infoContext: string;
    infoPrefixes: Record<InfoKind, string>;
  };
  openingLines: string[];
  jobRequirements: string[];
  initialWolfStats: WolfStats;
  visitors: VisitorType[];
  spawnQueue: SpawnEntry[];
  thoughtCards: ThoughtCard[];
  equipmentCards: EquipmentCard[];
  tools: ToolItem[];
};

export type RuntimeVisitor = {
  runtimeId: string;
  visitorId: string;
  lane: number;
  progress: number;
  bias: number;
  like: number;
  currentFocus: FocusKey;
  needLine: string;
  currentFact: string;
  atCounter?: boolean;
  queuedAtCounter?: boolean;
  leaving?: boolean;
  serviceWait: number;
  queueWait: number;
  patienceLimit?: number;
  serviceQuality?: number;
  serviceLabel?: string;
  pauseRemaining: number;
  matchCount: number;
  storyLines: string[];
  storyStep: number;
  roundScores: number[];
  reactionLine?: string;
  reactionReason?: string;
  reactionTtl: number;
  aiTouched?: boolean;
  aiNote?: string;
  agentMemory: AgentMemory;
  heardRumorIds: string[];
  rumorLine?: string;
  exitScore?: number;
  exitTrustDelta?: number;
  exitServiceLabel?: string;
  exitSharedSecret?: boolean;
  handledCards: string[];
  handledCardIds: string[];
};

export type NpcServiceReplyRequest = {
  visitorId: string;
  visitorName: string;
  visitorShortName: string;
  visitorFact: string;
  focus: FocusKey;
  storyLine: string;
  nextStoryLine?: string;
  storyStep: number;
  totalStorySteps: number;
  accuracy: number;
  misses: number;
  timeUsed: number;
  timeLeft: number;
  queueWait: number;
  serviceQuality: number;
  isFinal: boolean;
  relationshipHint?: string;
  agentMemory?: AgentMemory;
  heardRumors?: string[];
};

export type NpcServiceReplyResult = {
  line: string;
  reason: string;
  biasDelta: number;
  likeDelta: number;
  nextLine?: string;
};

export type RhythmChallenge = {
  visitorRuntimeId: string;
  sequence: string[];
  index: number;
  hits: number;
  misses: number;
  timeLeft: number;
  totalTime: number;
  started: boolean;
  failed?: boolean;
  failTtl?: number;
  wrongIndex?: number;
  preference: "steady" | "strict" | "lenient" | "speedy";
};

export type PlacedThought = {
  instanceId: string;
  cardId: string;
  lane: number;
  col: number;
};

export type CreditDrop = {
  id: string;
  lane: number;
  col: number;
  value: number;
  ttl: number;
};

export type ServedVisitor = {
  id: string;
  visitorId?: string;
  name: string;
  shortName?: string;
  className?: string;
  focus?: FocusKey;
  personality?: string;
  score: number;
  trustDelta: number;
  waitSeconds?: number;
  serviceLabel?: string;
  sharedSecret?: boolean;
};

export type ResultSummary = {
  averageScore: number;
  stars: number;
  served: ServedVisitor[];
  rumors?: ForestRumor[];
  jobTrust: number;
  bestCardName: string;
  weekProcess?: WeekProcessSummary;
};

export type SettlementEvaluation = {
  recruiter: string;
  wolf: string;
  advisor?: string;
  roundtable?: RoundtableLine[];
  decision?: string;
};

export type FairyTaleEpilogue = {
  title: string;
  subtitle: string;
  headline: string;
  pages: string[];
  bubbles?: string[];
  lesson: string;
  closingLine: string;
};

export type FairyTaleIllustration = {
  index: number;
  prompt: string;
  caption: string;
  imageUrl?: string;
};

export type RoundtableLine = {
  speaker: string;
  line: string;
  className: string;
};

export type VisitorReactionRequest = {
  visitorName: string;
  visitorShortName: string;
  visitorFact: string;
  visitorLine: string;
  focus: FocusKey;
  cardId: string;
  cardName: string;
  cardEffect: string;
  cardKind?: InfoKind | "gift";
  cardMessage?: string;
  cardReason?: string;
  sourceTags?: string[];
  isMatched: boolean;
};

export type VisitorReactionResult = {
  line: string;
  reason: string;
  biasDelta: number;
  likeDelta: number;
  nextFocus?: FocusKey;
  needLine?: string;
};

export type PreparedInfoRequest = {
  kind: InfoKind;
  targetFocus: FocusKey;
  sourceTags: string[];
  lane: number;
  col: number;
  scenario?: string;
  protagonistName?: string;
  jobName?: string;
  levelId?: string;
};

export type PreparedInfoResult = {
  name: string;
  message: string;
  reason: string;
  effectText: string;
  targetFocus: FocusKey;
};

export type ForestRumorRequest = {
  visitorName: string;
  visitorShortName: string;
  visitorId?: string;
  focus?: FocusKey;
  caseSummary?: string;
  secret?: string;
  score: number;
  serviceLabel?: string;
  sharedSecret?: boolean;
};

export type ForestRumorResult = {
  line: string;
  tone: RumorTone;
  biasDelta: number;
  likeDelta: number;
  focus?: FocusKey;
};

export type SocialGift = {
  id: string;
  name: string;
  sprite: string;
  description: string;
  tags: string[];
  levelId?: string;
};

export type SocialEvent = {
  id: string;
  levelId: string;
  title: string;
  hostId: string;
  description: string;
  clue: string;
  preferredGiftTags: string[];
  invitedIds: string[];
};

export type WeekNpcSocialState = {
  visitorId: string;
  trust: number;
  biasShift: number;
  contactCount: number;
  giftIds: string[];
  clues: string[];
  metDays: number[];
};

export type WeekDaySummary = {
  day: number;
  served: ServedVisitor[];
  averageScore: number;
  jobTrust: number;
  bestCardName: string;
};

export type WeekEventLine = {
  speakerId: string;
  speaker: string;
  className: string;
  line: string;
};

export type WeekEventImpact = {
  visitorId: string;
  trustDelta: number;
  biasDelta: number;
};

export type WeekEventScene = {
  title: string;
  setup: string;
  hostLine: string;
  lines: WeekEventLine[];
  impacts: WeekEventImpact[];
};

export type WeekProcessState = {
  levelId: string;
  day: number;
  maxDays: number;
  daySummaries: WeekDaySummary[];
  social: Record<string, WeekNpcSocialState>;
  eventScene?: WeekEventScene;
};

export type WeekProcessSummary = {
  days: WeekDaySummary[];
  social: Record<string, WeekNpcSocialState>;
  eventTitle?: string;
  voteLines: WeekEventLine[];
};

export type PhoneMessage = {
  id: string;
  sender: "owner" | "npc" | "system";
  text: string;
};

export type FollowUpOption = {
  id: string;
  text: string;
  tone: "comfort" | "ask" | "fact" | "gift";
};

export type PhoneReplyRequest = {
  levelId: string;
  owner: PhoneOwnerKey;
  protagonistName: string;
  jobName: string;
  visitorId: string;
  visitorName: string;
  visitorShortName: string;
  visitorFact: string;
  visitorLine: string;
  visitorSecret?: string;
  caseSummary?: string;
  focus?: FocusKey;
  relationshipHints?: string[];
  eventTitle?: string;
  eventClue?: string;
  selectedText?: string;
  giftName?: string;
  giftTags?: string[];
  history: string[];
};

export type PhoneReplyResult = {
  reply: string;
  trustDelta: number;
  biasDelta: number;
  clue?: string;
};

export type WeekEventRequest = {
  levelId: string;
  day: number;
  protagonistName: string;
  jobName: string;
  eventTitle: string;
  eventDescription: string;
  eventClue: string;
  hostName: string;
  hostId: string;
  invited: Array<{
    id: string;
    name: string;
    shortName: string;
    className: string;
    bias: number;
    trust: number;
    caseSummary?: string;
    secret?: string;
  }>;
  dayServed: Array<{
    visitorId?: string;
    shortName?: string;
    score: number;
    serviceLabel?: string;
  }>;
};

export type OutfitRequest = {
  prompt: string;
  currentRole: string;
};

export type OutfitResult = {
  name: string;
  reason: string;
  effectText: string;
  appearanceAffinity: number;
  voiceWarmth: number;
  professionalism: number;
  likeBonus: number;
  placement: OutfitPlacement;
  imageUrl?: string;
  imagePrompt?: string;
};

export type ServiceDraft = {
  category: ServiceCategory;
  tone: ServiceTone;
  action: ServiceAction;
};
