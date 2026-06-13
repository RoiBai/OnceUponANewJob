import type { CreditDrop, LevelContent, PlacedThought, RhythmChallenge, RuntimeVisitor, ThoughtCard, VisitorType } from "../types";
import { spriteAssets } from "../data/spriteAssets";
import { Visitor } from "./Visitor";

type ScoreBubble = {
  id: string;
  lane: number;
  score: number;
  trustDelta: number;
  matchLabel?: string;
  ttl: number;
};

type Props = {
  visitors: RuntimeVisitor[];
  level: LevelContent;
  visitorTypes: VisitorType[];
  creditDrops: CreditDrop[];
  placedThoughts: PlacedThought[];
  thoughtCards: ThoughtCard[];
  selectedThought?: ThoughtCard;
  selectedToolId?: string;
  rhythm?: RhythmChallenge;
  speakingVisitorId?: string;
  scoreBubbles: ScoreBubble[];
  shaken: boolean;
  onCollectCredit: (dropId: string) => void;
  onPlaceThought: (lane: number, col: number) => void;
  onVisitorClick: (runtimeId: string) => void;
};

export function GameBoard({
  visitors,
  level,
  visitorTypes,
  creditDrops,
  placedThoughts,
  thoughtCards,
  selectedThought,
  selectedToolId,
  rhythm,
  speakingVisitorId,
  scoreBubbles,
  shaken,
  onCollectCredit,
  onPlaceThought,
  onVisitorClick
}: Props) {
  return (
    <section className={`game-board ${selectedThought ? "show-place-targets" : ""} ${shaken ? "target-shake" : ""}`}>
      <div className="board-label">
        <span>{level.boardCopy.title}</span>
        <small>{selectedThought ? `选择格子放置：${selectedThought.name}` : level.boardCopy.idleHint}</small>
      </div>
      {[0, 1, 2].map((lane) => (
        <div className="lane" key={lane}>
          <div className="lane-phone">☎ {lane + 1}</div>
          <div className="lane-grid">
            {[0, 1, 2, 3, 4].map((col) => {
              const placed = placedThoughts.find((item) => item.lane === lane && item.col === col);
              const credit = creditDrops.find((item) => item.lane === lane && item.col === col);
              const card = placed ? thoughtCards.find((item) => item.id === placed.cardId) : undefined;
              const active = visitors.some(
                (visitor) => visitor.lane === lane && visitor.pauseRemaining > 0 && Math.abs(visitor.progress - cellTrigger(col)) < 1
              );
              return (
                <button
                  className={`lane-cell ${selectedThought ? "placeable" : ""} ${placed ? "occupied" : ""} ${active ? "working" : ""} ${credit ? "has-credit" : ""}`}
                  disabled={Boolean(placed && !credit) || (!selectedThought && !credit)}
                  key={`${lane}-${col}`}
                  onClick={() => (credit ? onCollectCredit(credit.id) : onPlaceThought(lane, col))}
                  title={credit ? `收集信用 +${credit.value}` : selectedThought ? `放置：${selectedThought.name}` : "选择绿色放置卡"}
                  type="button"
                >
                  {credit ? <span className="credit-drop">+{credit.value}</span> : null}
                  {card ? (
                    <span className={`placed-card placed-${card.id} ${active ? "working" : ""}`}>
                      <b><img alt="" src={thoughtIcon(card)} /></b>
                      <small>{card.name}</small>
                      <span className={`prop-effect effect-${card.id}`} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {visitors
            .filter((visitor) => visitor.lane === lane)
            .map((visitor) => {
              const type = visitorTypes.find((item) => item.id === visitor.visitorId)!;
              return (
                <Visitor
                  canSpeak={visitor.runtimeId === speakingVisitorId || (Boolean(visitor.leaving) && Boolean(visitor.reactionLine))}
                  key={visitor.runtimeId}
                  rhythm={visitor.runtimeId === rhythm?.visitorRuntimeId ? rhythm : undefined}
                  selected={selectedToolId === "dissolver"}
                  type={type}
                  visitor={visitor}
                  onClick={() => onVisitorClick(visitor.runtimeId)}
                />
              );
            })}
          {scoreBubbles
            .filter((bubble) => bubble.lane === lane)
            .map((bubble) => (
              <div className="score-bubble" key={bubble.id}>
                {bubble.score} 分
                {bubble.matchLabel ? <em>{bubble.matchLabel}</em> : null}
                <small>信任 {bubble.trustDelta >= 0 ? "+" : ""}{bubble.trustDelta}</small>
              </div>
            ))}
        </div>
      ))}
    </section>
  );
}

function cellTrigger(col: number) {
  return 12 + (4 - col) * 16;
}

function thoughtIcon(card: ThoughtCard) {
  if (card.kind === "bulletin") return spriteAssets.icons.ai_bulletin;
  if (card.kind === "flyer") return spriteAssets.icons.ai_flyer;
  if (card.kind === "sms") return spriteAssets.icons.ai_sms;
  return spriteAssets.icons[card.id as keyof typeof spriteAssets.icons];
}
