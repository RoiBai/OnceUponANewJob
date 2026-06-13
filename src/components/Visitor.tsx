import type { RhythmChallenge, RuntimeVisitor, VisitorType } from "../types";
import { VisitorSprite } from "./PixelSprite";
import type { CSSProperties } from "react";
import { spriteAssets } from "../data/spriteAssets";

type Props = {
  visitor: RuntimeVisitor;
  type: VisitorType;
  onClick: () => void;
  selected: boolean;
  canSpeak: boolean;
  rhythm?: RhythmChallenge;
};

export function Visitor({ visitor, type, onClick, selected, canSpeak }: Props) {
  const focus = visitor.currentFocus;
  const showMainSpeech =
    canSpeak && visitor.reactionTtl > 0 && Boolean(visitor.reactionLine) && (!visitor.queuedAtCounter || Boolean(visitor.leaving));
  const classes = [
    "visitor-token",
    `lane-${visitor.lane}`,
    `visitor-focus-${focus}`,
    selected ? "selected" : "",
    visitor.pauseRemaining > 0 ? "paused" : "",
    visitor.atCounter ? "at-counter" : "",
    visitor.queuedAtCounter ? "queued" : "",
    visitor.leaving ? "leaving angry" : "",
    visitor.queueWait > patienceLimit(visitor, type) * 0.68 && visitor.queuedAtCounter ? "impatient" : "",
    visitor.matchCount > 0 ? "matched" : "",
    visitor.reactionTtl > 0 ? "reacting" : "",
    visitor.reactionLine?.includes("思考中") || visitor.reactionLine?.includes("阅读中") ? "thinking" : ""
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={classes}
      onClick={onClick}
      style={{ right: `${visitor.progress}%` }}
      title={visitor.needLine}
      type="button"
    >
      <div className="visitor-hud">
        <Meter className="bias" value={visitor.bias} />
        <Meter className="like" value={visitor.like} />
      </div>
      {visitor.queuedAtCounter && !visitor.leaving ? (
        <span className="visitor-patience-clock">
          <i style={{ "--clock": `${patiencePercent(visitor, type)}%` } as CSSProperties & Record<"--clock", string>} />
          <b>{Math.max(0, Math.ceil(patienceLimit(visitor, type) - visitor.queueWait))}秒</b>
        </span>
      ) : null}
      {(visitor.leaving || (visitor.queuedAtCounter && visitor.queueWait > patienceLimit(visitor, type) * 0.75)) ? (
        <span className="visitor-anger-flame">
          <img alt="" src={spriteAssets.effects.angerFlame} />
        </span>
      ) : null}
      {visitor.pauseRemaining > 0 ? <span className="visitor-pause">停</span> : null}
      {visitor.atCounter ? <span className="visitor-counter">柜台</span> : null}
      {visitor.queuedAtCounter ? <span className="visitor-queue-bubble">排队中...</span> : null}
      {visitor.matchCount > 0 ? <span className="visitor-match">✓</span> : null}
      {visitor.pauseRemaining > 0 ? (
        <span className="visitor-think-dots">
          <i />
          <i />
          <i />
        </span>
      ) : null}
      {showMainSpeech ? (
        <div className="visitor-speech-bubble">
          <b>{visitor.reactionLine}</b>
          {visitor.reactionReason ? <small>{visitor.reactionReason}</small> : null}
        </div>
      ) : null}
      <VisitorSprite visitor={type} />
      <div className="visitor-name">{type.shortName}</div>
    </button>
  );
}

function patiencePercent(visitor: RuntimeVisitor, type: VisitorType) {
  return Math.max(0, Math.min(100, 100 - (visitor.queueWait / patienceLimit(visitor, type)) * 100));
}

function patienceLimit(visitor: RuntimeVisitor, type: VisitorType) {
  return visitor.patienceLimit || type.patience;
}

function Meter({ className, value }: { className: string; value: number }) {
  return (
    <i className={`mini-meter ${className}`}>
      <b style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </i>
  );
}
