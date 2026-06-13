import { spriteAssets } from "./spriteAssets";
import type { SocialEvent, SocialGift } from "../types";

export const socialGifts: SocialGift[] = [
  {
    id: "moon_bell",
    name: "月亮风铃",
    sprite: spriteAssets.gifts.moonBell,
    description: "轻轻响，不吓人。",
    tags: ["comfort", "child", "birthday", "soft"],
    levelId: "wolf-hotline"
  },
  {
    id: "chestnut_cake",
    name: "栗子小蛋糕",
    sprite: spriteAssets.gifts.chestnutCake,
    description: "适合急着赶路的人。",
    tags: ["speed", "sweet", "party"],
    levelId: "wolf-hotline"
  },
  {
    id: "proof_notebook",
    name: "证据小本",
    sprite: spriteAssets.gifts.proofNotebook,
    description: "把流程写清楚。",
    tags: ["evidence", "record", "work"],
    levelId: "wolf-hotline"
  },
  {
    id: "herb_tea",
    name: "安神草茶",
    sprite: spriteAssets.gifts.herbTea,
    description: "温温的，先别急。",
    tags: ["comfort", "herb", "sleep"],
    levelId: "witch-pharmacy"
  },
  {
    id: "shell_cream",
    name: "贝壳修复膏",
    sprite: spriteAssets.gifts.shellCream,
    description: "给壳和小伤口用。",
    tags: ["medicine", "shell", "gentle"],
    levelId: "witch-pharmacy"
  },
  {
    id: "cat_bookmark",
    name: "黑猫书签",
    sprite: spriteAssets.gifts.blackCatBookmark,
    description: "夹在药草书里。",
    tags: ["evidence", "cat", "study"],
    levelId: "witch-pharmacy"
  }
];

export const socialEvents: SocialEvent[] = [
  {
    id: "squirrel_birthday",
    levelId: "wolf-hotline",
    title: "松鼠的勇气生日派对",
    hostId: "squirrel_courier",
    description: "松鼠说自己胆子最大，其实也怕聚会冷场。",
    clue: "他喜欢快、甜、能分享的小礼物。",
    preferredGiftTags: ["speed", "sweet", "party"],
    invitedIds: ["rabbit_mom", "fox_parent", "goat_gardener", "crow_critic"]
  },
  {
    id: "bat_sleep_check",
    levelId: "witch-pharmacy",
    title: "蝙蝠的月光复诊",
    hostId: "bat_sleep",
    description: "小蝙蝠想复诊，又怕大家笑他睡不着。",
    clue: "他需要温和的药草和可靠记录。",
    preferredGiftTags: ["herb", "sleep", "evidence"],
    invitedIds: ["frog_throat", "raven_eye", "snail_shell"]
  }
];

export const socialRelationships: Record<string, string[]> = {
  rabbit_mom: ["fox_parent", "rabbit_child_fever"],
  fox_parent: ["rabbit_mom", "deer_student"],
  squirrel_courier: ["goat_gardener", "raccoon_shopkeeper"],
  crow_critic: ["owl_librarian", "raven_eye"],
  goat_gardener: ["raccoon_shopkeeper", "squirrel_courier"],
  bat_sleep: ["raven_eye", "frog_throat"],
  raven_eye: ["bat_sleep", "crow_critic"],
  snail_shell: ["mouse_pollen", "frog_throat"],
  frog_throat: ["bat_sleep", "snail_shell"],
  rabbit_child_fever: ["rabbit_mom", "bear_honey"]
};

export function giftsForLevel(levelId: string) {
  return socialGifts.filter((gift) => !gift.levelId || gift.levelId === levelId);
}

export function eventsForLevel(levelId: string) {
  return socialEvents.filter((event) => event.levelId === levelId);
}
