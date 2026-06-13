import { Sparkles } from "lucide-react";
import { infoKindOptions, infoTagCost, prepGearCosts } from "../data/aiBoardOptions";
import { generateWolfPrepProblems, type WolfPrepProblem } from "../services/aiService";
import { WolfSprite } from "./PixelSprite";
import type { EquipmentCard, InfoKind, LevelContent, MagicPotion, PreparedInfoCard, PreparedInfoRequest } from "../types";
import { useEffect, useMemo, useState } from "react";

type Props = {
  level: LevelContent;
  equipmentCards: EquipmentCard[];
  preparedCards: PreparedInfoCard[];
  selectedGearIds: string[];
  potions: MagicPotion[];
  selectedPotionIds: string[];
  prepBudget: number;
  pointsLeft: number;
  generating: boolean;
  onCreateInfo: (request: PreparedInfoRequest) => void;
  onDrinkPotion: (potion: MagicPotion) => void;
  onRemoveInfo: (id: string) => void;
  onStart: () => void;
};

const fallbackProblems: WolfPrepProblem[] = [
  { id: "fang", text: "獠牙会吓到小朋友", focus: "appearance", scienceTag: "獠牙科普" },
  { id: "voice", text: "低音总被当成威胁", focus: "voice", scienceTag: "低音说明" },
  { id: "story", text: "旧童话说狼不可信", focus: "evidence", scienceTag: "旧事澄清" },
  { id: "kids", text: "孩子一听狼就紧张", focus: "comfort", scienceTag: "安抚练习" }
];

const intentOptions = ["科普", "安抚", "证明", "提醒"];

export function PreparationScreen({
  level,
  equipmentCards,
  preparedCards,
  selectedGearIds,
  potions,
  selectedPotionIds,
  prepBudget,
  pointsLeft,
  generating,
  onCreateInfo,
  onDrinkPotion,
  onRemoveInfo,
  onStart
}: Props) {
  const [kind, setKind] = useState<InfoKind>("bulletin");
  const [problems, setProblems] = useState<WolfPrepProblem[]>(fallbackProblems);
  const [selectedProblemId, setSelectedProblemId] = useState(fallbackProblems[0].id);
  const [intent, setIntent] = useState("科普");
  const [selectedPotionId, setSelectedPotionId] = useState("");
  const [lane, setLane] = useState(1);
  const [col, setCol] = useState(2);

  useEffect(() => {
    let alive = true;
    generateWolfPrepProblems(level).then((items) => {
      if (!alive) return;
      setProblems(items);
      setSelectedProblemId(items[0]?.id || fallbackProblems[0].id);
    });
    return () => {
      alive = false;
    };
  }, [level]);

  useEffect(() => {
    setSelectedPotionId((current) => current || potions[0]?.id || "");
  }, [potions]);

  const selectedProblem = problems.find((item) => item.id === selectedProblemId) || problems[0] || fallbackProblems[0];
  const kindConfig = infoKindOptions.find((item) => item.kind === kind)!;
  const sourceTags = [selectedProblem.scienceTag, selectedProblem.text, intent].filter(Boolean);
  const totalInfoCost = kindConfig.cost + sourceTags.length * infoTagCost;
  const previewMessage = previewInfoMessage(selectedProblem, intent, kind, level);
  const selectedGearCost = useMemo(
    () => selectedGearIds.reduce((sum, id) => sum + prepCostForGear(id, equipmentCards), 0),
    [equipmentCards, selectedGearIds]
  );
  const selectedPotion = potions.find((potion) => potion.id === selectedPotionId) || potions[0];
  const potionCost = potions.filter((potion) => selectedPotionIds.includes(potion.id)).reduce((sum, potion) => sum + potion.cost, 0);
  const infoCost = preparedCards.reduce((sum, card) => sum + card.prepCost, 0);
  const infoTagPoints = sourceTags.length * infoTagCost;
  const canCreate = pointsLeft >= totalInfoCost && !generating;
  const equippedClasses = equipmentCards.filter((card) => selectedGearIds.includes(card.id)).map((card) => card.visualClass);

  return (
    <main className={`prep-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <section className="prep-copy">
        <p className="eyebrow">准备阶段</p>
        <h1>{level.prepCopy.headline}</h1>
        <p>
          你有 <b>{prepBudget}</b> 点准备信用。{level.prepCopy.description}
        </p>
        <div className="prep-credit-bar" aria-label="准备点数">
          <strong>准备点数</strong>
          <b>{formatPoints(pointsLeft)}</b>
          <span>/ {formatPoints(prepBudget)} 点</span>
          <em>
            信息 {formatPoints(infoCost)} · 药水 {formatPoints(potionCost)} · 工作服 {formatPoints(selectedGearCost)}
          </em>
        </div>
      </section>

      <section className="prep-layout issue-mode">
        <div className="prep-wolf-stage">
          <div className="prep-panel-title">
            <strong>{level.prepCopy.problemTitle}</strong>
            <span>剩余 {pointsLeft} 点</span>
          </div>
          <div className="issue-wolf-scene">
            <WolfSprite
              ariaLabel={level.protagonist.name}
              customLayers={equipmentCards.filter((card) => selectedGearIds.includes(card.id) && card.customImageUrl)}
              equippedClasses={equippedClasses}
              mood="hopeful"
              protagonist={level.protagonist.key}
              speaking={selectedGearIds.length > 0}
            />
            {problems.map((problem, index) => (
              <button
                className={`wolf-issue-bubble issue-${index + 1} ${selectedProblem.id === problem.id ? "selected" : ""}`}
                key={problem.id}
                onClick={() => setSelectedProblemId(problem.id)}
                type="button"
              >
                {problem.text}
              </button>
            ))}
          </div>

          <div className="prep-lanes-preview">
            {[0, 1, 2].map((laneIndex) => (
              <div className="prep-lane-preview" key={laneIndex}>
                <b>{laneIndex + 1}线</b>
                <div>
                  {[0, 1, 2, 3, 4].map((colIndex) => {
                    const placed = preparedCards.find((card) => card.lane === laneIndex && card.col === colIndex);
                    const isDraft = lane === laneIndex && col === colIndex && !placed;
                    return (
                      <button
                        className={`${placed ? "filled" : ""} ${isDraft ? "draft" : ""}`}
                        key={`${laneIndex}-${colIndex}`}
                        onClick={() => {
                          setLane(laneIndex);
                          setCol(colIndex);
                        }}
                        type="button"
                      >
                        {placed ? (
                          <span className={`mini-info-object preview-${placed.kind}`}>
                            <strong>{placed.name}</strong>
                            <small>{placed.message}</small>
                            <i
                              onClick={(event) => {
                                event.stopPropagation();
                                onRemoveInfo(placed.id);
                              }}
                            >
                              ×
                            </i>
                          </span>
                        ) : isDraft ? (
                          <span className={`mini-info-object preview-${kind} ghost`}>
                            <strong>{kindConfig.name}</strong>
                            <small>{previewMessage}</small>
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="ai-board-builder issue-builder">
          <div className="prep-panel-title">
            <strong>制作一条信息</strong>
            <span className="cost-pill">本条 {formatPoints(totalInfoCost)} 点</span>
          </div>

          <div className="selected-issue-card">
            <b>{selectedProblem.text}</b>
            <span>{intent} · {kindConfig.name}</span>
            <em>
              载体 {formatPoints(kindConfig.cost)} 点 · 问题词 {formatPoints(infoTagPoints)} 点 · 剩余 {formatPoints(pointsLeft)} 点
            </em>
          </div>

          <div className="intent-row">
            {intentOptions.map((option) => (
              <button className={intent === option ? "selected" : ""} key={option} onClick={() => setIntent(option)} type="button">
                {option}
              </button>
            ))}
          </div>

          <div className="prep-choice-row big-kind-row">
            {infoKindOptions.map((option) => (
              <button className={kind === option.kind ? "selected" : ""} key={option.kind} onClick={() => setKind(option.kind)} type="button">
                <b>{option.icon}</b>
                <span>{option.name}</span>
                <small>{option.description}</small>
              </button>
            ))}
          </div>

          <div className="workbench-preview simplified">
            <span className={`info-object-preview preview-${kind}`}>
              <b>{displayInfoKindName(level, kindConfig.name)}</b>
              <i>{previewMessage}</i>
              <em>{lane + 1}线 {col + 1}格</em>
            </span>
          </div>

          <button
            className="synthesize-button"
            disabled={!canCreate}
            onClick={() =>
              onCreateInfo({
                kind,
                targetFocus: selectedProblem.focus,
                sourceTags,
                lane,
                col,
                scenario: level.prepCopy.infoContext,
                protagonistName: level.protagonist.name,
                jobName: level.protagonist.jobTitle,
                levelId: level.id
              })
            }
            type="button"
          >
            <Sparkles size={17} />
            {generating ? "正在制作..." : `制作并放上去 · ${formatPoints(totalInfoCost)}点`}
          </button>
        </div>

        <div className="prep-loadout potion-lab">
          <div className="prep-panel-title">
            <strong>{level.prepCopy.potionTitle}</strong>
            <span>已用 {potionCost} 点</span>
          </div>
          <p className="potion-help">{level.prepCopy.potionHelp}</p>

          <div className="potion-shelf">
            {potions.length ? (
              potions.map((potion) => {
                const selected = potion.id === selectedPotion?.id;
                const drunk = selectedPotionIds.includes(potion.id);
                return (
                  <button
                    className={`${selected ? "selected" : ""} ${drunk ? "drunk" : ""} potion-${potion.color}`}
                    key={potion.id}
                    onClick={() => setSelectedPotionId(potion.id)}
                    type="button"
                  >
                    <span className="potion-bottle"><i /></span>
                    <strong>{potion.name}</strong>
                    <small>{potion.cost}点</small>
                  </button>
                );
              })
            ) : (
              <div className="potion-empty">药水正在咕噜咕噜...</div>
            )}
          </div>

          {selectedPotion ? (
            <article className={`potion-detail potion-${selectedPotion.color}`}>
              <div className="potion-large">
                <span className="potion-bottle"><i /></span>
              </div>
              <div>
                <strong>{selectedPotion.name}</strong>
                <p>{selectedPotion.story}</p>
                <em>{selectedPotion.effectText}</em>
              </div>
              <button
                disabled={!selectedPotionIds.includes(selectedPotion.id) && pointsLeft < selectedPotion.cost}
                onClick={() => onDrinkPotion(selectedPotion)}
                type="button"
              >
                {selectedPotionIds.includes(selectedPotion.id) ? "已经喝下" : level.prepCopy.potionDrinkLabel}
              </button>
            </article>
          ) : null}

          <div className="fixed-outfit-note">
            <b>{level.prepCopy.fixedOutfitLabel}</b>
            <span>{level.prepCopy.fixedOutfitText}</span>
          </div>
        </div>

        <div className="prep-summary-strip">
          <b>已放置 {preparedCards.length} 张信息</b>
          <span>信息 {infoCost} 点 · 药水 {potionCost} 点 · 职业装 {selectedGearCost} 点</span>
        </div>
      </section>

      <button className="primary-button prep-start" onClick={onStart} type="button">
        {level.prepCopy.startButton}
      </button>
    </main>
  );
}

function prepCostForGear(id: string, equipmentCards: EquipmentCard[]) {
  return equipmentCards.find((card) => card.id === id)?.prepCost ?? prepGearCosts[id] ?? 6;
}

function previewInfoMessage(problem: WolfPrepProblem, intent: string, kind: InfoKind, level: LevelContent) {
  const prefix = level.prepCopy.infoPrefixes[kind] || (kind === "bulletin" ? "科普时间：" : kind === "flyer" ? "今日传单：" : "短信提醒：");
  const pharmacy = level.id === "witch-pharmacy";
  if (pharmacy) {
    if (problem.text.includes("毒") || problem.scienceTag.includes("配方")) return `${prefix}药方写清来源`;
    if (problem.text.includes("黑猫")) return `${prefix}黑猫只是陪诊员`;
    if (problem.text.includes("锅") || problem.text.includes("药水")) return `${prefix}药锅只煮草药`;
    if (problem.text.includes("药名")) return `${prefix}药名要慢慢读`;
    if (problem.focus === "comfort") return `${prefix}先量体温再用药`;
    if (problem.focus === "efficiency") return `${prefix}先分症状轻重`;
    if (problem.focus === "voice") return `${prefix}问诊可以轻声说`;
    return `${prefix}药剂师会记录用量`;
  }
  if (problem.text.includes("爪")) return `${prefix}狼爪会定期修剪`;
  if (problem.text.includes("牙") || problem.scienceTag.includes("牙")) return `${prefix}狼牙会自然换新`;
  if (problem.text.includes("低音") || problem.focus === "voice") return `${prefix}低音也能轻声说`;
  if (problem.text.includes("童话") || problem.focus === "evidence") return `${prefix}旧故事不等于本人`;
  if (intent === "安抚" || problem.focus === "comfort") return `${prefix}害怕时可以慢慢说`;
  if (intent === "提醒" || problem.focus === "efficiency") return `${prefix}先说问题再给方案`;
  return `${prefix}先听完再判断`;
}

function displayInfoKindName(level: LevelContent, fallback: string) {
  if (level.id !== "witch-pharmacy") return fallback;
  if (fallback === "公告栏") return "药房公告";
  if (fallback === "传单") return "取药传单";
  if (fallback === "短信") return "问诊短信";
  return fallback;
}

function formatPoints(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
