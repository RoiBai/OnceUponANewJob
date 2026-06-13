import type { FocusKey, InfoKind, WolfReplyKind } from "../types";

export const prepBudget = 20;
export const infoTagCost = 0.5;
export const customOutfitCost = 2;

export const infoKindOptions: Array<{
  kind: InfoKind;
  name: string;
  icon: string;
  cost: number;
  dwellSeconds: number;
  description: string;
}> = [
  { kind: "bulletin", name: "公告栏", icon: "证", cost: 7, dwellSeconds: 3, description: "读久一点，降偏见" },
  { kind: "flyer", name: "传单", icon: "单", cost: 5, dwellSeconds: 1.6, description: "路过拿走，增好感" },
  { kind: "sms", name: "短信", icon: "信", cost: 4, dwellSeconds: 1, description: "提前提醒，适合效率" }
];

export const focusOptions: Array<{ focus: FocusKey; label: string; icon: string }> = [
  { focus: "appearance", label: "怕外表", icon: "牙" },
  { focus: "voice", label: "怕声音", icon: "声" },
  { focus: "efficiency", label: "要效率", icon: "快" },
  { focus: "evidence", label: "要证据", icon: "证" },
  { focus: "comfort", label: "要安抚", icon: "心" }
];

export const infoTags = [
  "热线训练合格",
  "低音不等于凶",
  "先听完再判断",
  "投诉会被记录",
  "三句话给方案",
  "孩子可以慢慢说",
  "有森林认证",
  "先发短信说明"
];

export const prepExamples: Array<{
  title: string;
  subtitle: string;
  kind: InfoKind;
  targetFocus: FocusKey;
  sourceTags: string[];
  lane: number;
  col: number;
}> = [
  {
    title: "兔妈妈安心板",
    subtitle: "公告栏：解释狼的热线训练",
    kind: "bulletin",
    targetFocus: "evidence",
    sourceTags: ["热线训练合格", "低音不等于凶", "先听完再判断"],
    lane: 1,
    col: 2
  },
  {
    title: "松鼠快递短信",
    subtitle: "短信：先告诉他三句话方案",
    kind: "sms",
    targetFocus: "efficiency",
    sourceTags: ["三句话给方案", "先发短信说明"],
    lane: 2,
    col: 3
  },
  {
    title: "小鹿轻声传单",
    subtitle: "传单：让紧张客户先放松",
    kind: "flyer",
    targetFocus: "voice",
    sourceTags: ["低音不等于凶", "孩子可以慢慢说"],
    lane: 0,
    col: 1
  }
];

export const prepGearCosts: Record<string, number> = {
  suit_navy: 2,
  headset: 8,
  warm_scarf: 6,
  service_badge: 7,
  polite_bowtie: 6,
  quick_notebook: 7,
  round_glasses: 6,
  soft_voice: 8
};

export const wolfReplyOptions: Array<{
  kind: WolfReplyKind;
  label: string;
  icon: string;
  cost: number;
  matches: FocusKey[];
}> = [
  { kind: "comfort", label: "安抚回应", icon: "心", cost: 5, matches: ["appearance", "comfort"] },
  { kind: "evidence", label: "讲证据", icon: "证", cost: 5, matches: ["evidence"] },
  { kind: "quick", label: "快速复述", icon: "快", cost: 5, matches: ["efficiency"] },
  { kind: "soft", label: "轻声回应", icon: "声", cost: 5, matches: ["voice", "comfort"] }
];
