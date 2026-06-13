import { ClipboardList, Keyboard, PhoneCall } from "lucide-react";
import type { LevelContent, RhythmChallenge, RuntimeVisitor, VisitorType } from "../types";

type Props = {
  activeVisitor?: RuntimeVisitor;
  activeType?: VisitorType;
  level: LevelContent;
  rhythm?: RhythmChallenge;
  onRhythmInput: (key: string) => void;
};

export function ServiceDesk({ activeVisitor, activeType, level, rhythm, onRhythmInput }: Props) {
  const pharmacy = level.id === "witch-pharmacy";
  const DeskIcon = pharmacy ? ClipboardList : PhoneCall;
  const deskIconLabel = pharmacy ? "问诊" : "热线";
  const waitingTitle = pharmacy ? "等待患者" : "等待客户";
  const emptyTitle = pharmacy ? "等待问诊" : "等待委托";
  const emptyBody = pharmacy ? "患者排到药房柜台后，病情会显示在这里。" : "客户排到柜台后，委托会显示在这里。";
  const emptyRunway = pharmacy ? "等待新的问诊委托" : "等待新的服务委托";
  const activeTip = pharmacy ? "看右侧病情，按蓝色键回应。" : "看右侧委托，按蓝色键回应。";
  const waitingTip = pharmacy ? "患者排到柜台后会出现节奏字母" : "客户排到柜台后会出现节奏字母";
  const progress = rhythm ? Math.max(0, Math.min(100, (rhythm.timeLeft / rhythm.totalTime) * 100)) : 0;
  const heartOpen = activeVisitor ? Math.max(0, Math.min(100, activeVisitor.like - activeVisitor.bias + 55)) : 0;
  const remaining = rhythm ? Math.max(0, rhythm.sequence.length - rhythm.index) : 0;
  const expectedKey = rhythm?.sequence[rhythm.index];
  const caseLine =
    activeVisitor && activeType
      ? activeVisitor.agentMemory.caseSummary.includes(activeVisitor.needLine)
        ? `担心：${activeType.line}`
        : activeVisitor.agentMemory.caseSummary
      : "";

  return (
    <section className="service-desk rhythm-desk">
      <div className="service-target rhythm-target">
        <strong>{level.boardCopy.counterTitle}</strong>
        {activeVisitor && activeType ? (
          <>
            <span className="focus-icon" aria-label={deskIconLabel}><DeskIcon size={15} /></span>
            <b>{activeType.shortName}</b>
            <small>{activeTip}</small>
            <span className="heart-meter">
              <i style={{ width: `${heartOpen}%` }} />
              <b>心门 {Math.round(heartOpen)}</b>
            </span>
            <em>
              第 {activeVisitor.storyStep + 1}/{activeVisitor.storyLines.length} 句 · {rhythm?.failed ? "按错了" : rhythm?.started ? `剩 ${rhythm.timeLeft.toFixed(1)}秒` : "按第一个键开始"}
            </em>
          </>
        ) : (
          <>
            <span className="focus-icon" aria-label={deskIconLabel}><DeskIcon size={15} /></span>
            <b>{waitingTitle}</b>
            <small>{waitingTip}</small>
          </>
        )}
      </div>

      <div className="rhythm-panel">
        <div className={`service-dialogue-card ${activeVisitor?.aiTouched ? "changed" : ""}`}>
          {activeVisitor && activeType ? (
            <>
              <span>{activeVisitor.aiTouched ? "委托更新" : "当前委托"}</span>
              <p>
                <b>{activeType.shortName}：</b>
                {activeVisitor.needLine}
              </p>
              <em>
                {caseLine} · {activeVisitor.rumorLine ? `听过：${activeVisitor.rumorLine} · ` : ""}
                第 {activeVisitor.storyStep + 1}/{activeVisitor.storyLines.length} 句
              </em>
            </>
          ) : (
            <>
              <span>{emptyTitle}</span>
              <p>{emptyBody}</p>
              <em>先收集信用，购买路上道具。</em>
            </>
          )}
        </div>
        <div className="rhythm-runway">
          <span style={{ width: `${progress}%` }} />
          {activeVisitor && rhythm ? (
            rhythm.sequence.map((letter, index) => (
              <button
                className={`${index === rhythm.index ? "active" : ""} ${index < rhythm.index ? "hit" : ""} ${
                  rhythm.failed && index === rhythm.wrongIndex ? "wrong" : ""
                }`}
                disabled={rhythm.failed}
                key={`${letter}-${index}`}
                onClick={() => onRhythmInput(letter)}
                type="button"
              >
                {letter}
              </button>
            ))
          ) : (
            <p><Keyboard size={16} /> {emptyRunway}</p>
          )}
        </div>
        <small>
          {rhythm?.failed
              ? "回应失误，对方会带着反馈离开。"
              : rhythm
                ? `当前键 ${expectedKey?.toUpperCase() || "-"} · 还要 ${remaining} 个 · 命中 ${rhythm.hits} · 跑偏 ${rhythm.misses}`
                : pharmacy
                  ? "患者到柜台后，用键盘或点击字母回应。"
                  : "客户到柜台后，用键盘或点击字母回应。"}
        </small>
        {rhythm && !rhythm.failed ? <b className="combo-chip">态度 {activeVisitor?.agentMemory.mood || "观察中"}</b> : null}
      </div>
    </section>
  );
}
