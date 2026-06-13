import { wolfReplyOptions } from "../data/aiBoardOptions";
import type { PreparedInfoCard, RuntimeVisitor, VisitorType, WolfReplyKind } from "../types";

type Props = {
  preparedCards: PreparedInfoCard[];
  visitors: RuntimeVisitor[];
  visitorTypes: VisitorType[];
  budget: number;
  onWolfReply: (kind: WolfReplyKind) => void;
};

export function LiveAiBoard({ preparedCards, visitors, visitorTypes, budget, onWolfReply }: Props) {
  const leadVisitor = [...visitors].sort((a, b) => b.progress - a.progress)[0];
  const leadType = leadVisitor ? visitorTypes.find((item) => item.id === leadVisitor.visitorId) : undefined;

  return (
    <section className="live-ai-board">
      <div className="live-ai-head">
        <strong>布告回响</strong>
        <span>{leadVisitor && leadType ? `${leadType.shortName} 想要：${leadVisitor.needLine}` : "等待客户进入队列"}</span>
      </div>
      <div className="live-info-strip">
        {preparedCards.length ? (
          preparedCards.map((card) => (
            <article key={card.id}>
              <b>{card.name}</b>
              <span>{card.message}</span>
              <em>{card.lane + 1}线 {card.col + 1}格</em>
            </article>
          ))
        ) : (
          <article className="empty-live-info">
            <b>无预投放</b>
            <span>仍可用手牌临时补救</span>
          </article>
        )}
      </div>
      <div className="wolf-reply-row">
        {wolfReplyOptions.map((option) => (
          <button disabled={budget < option.cost || !leadVisitor} key={option.kind} onClick={() => onWolfReply(option.kind)} type="button">
            <b>{option.icon}</b>
            <span>{option.label}</span>
            <small>{option.cost}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
