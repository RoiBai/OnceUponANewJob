import { useState } from "react";
import type { EquipmentCard, GameCard, ThoughtCard, ToolItem } from "../types";
import { spriteAssets } from "../data/spriteAssets";

type Props = {
  thoughtCards: ThoughtCard[];
  equipmentCards: EquipmentCard[];
  tools: ToolItem[];
  budget: number;
  selectedCardId?: string;
  selectedToolId?: string;
  cooldowns: Record<string, number>;
  cardCooldowns: Record<string, number>;
  equippedCounts: Record<string, number>;
  onSelectCard: (card: GameCard) => void;
  onUseTool: (tool: ToolItem) => void;
};

export function CardHand({
  thoughtCards,
  equipmentCards,
  tools,
  budget,
  selectedCardId,
  selectedToolId,
  cooldowns,
  cardCooldowns,
  equippedCounts,
  onSelectCard,
  onUseTool
}: Props) {
  const [equipmentPage, setEquipmentPage] = useState(0);
  const equipmentPageCount = Math.max(1, Math.ceil(equipmentCards.length / 2));
  const normalizedPage = equipmentPage % equipmentPageCount;
  const visibleEquipment = equipmentCards.length
    ? Array.from({ length: Math.min(2, equipmentCards.length) }, (_, index) => equipmentCards[(normalizedPage * 2 + index) % equipmentCards.length])
    : [];
  const visibleCards: GameCard[] = [...thoughtCards, ...visibleEquipment].slice(0, 5);

  return (
    <section className="card-hand">
      <div className="hand-title">
        <strong>手牌</strong>
        <span>收集信用，购买路上道具</span>
        {equipmentCards.length ? (
          <button className="swap-hand-button" onClick={() => setEquipmentPage((page) => (page + 1) % equipmentPageCount)} type="button">
            换配饰 {normalizedPage + 1}/{equipmentPageCount}
          </button>
        ) : null}
      </div>
      <div className="card-row compact">
        {visibleCards.map((card) => {
          const maxed = card.type === "equipment" && (equippedCounts[card.id] || 0) >= card.maxStacks;
          const cooldown = cardCooldowns[card.id] || 0;
          return (
            <CardButton
              card={card}
              cooldown={cooldown}
              disabled={budget < card.cost || maxed || cooldown > 0}
              key={card.id}
              selected={selectedCardId === card.id}
              onClick={() => onSelectCard(card)}
            />
          );
        })}
      </div>
      <div className="tool-box">
        {tools.map((tool) => {
          const left = cooldowns[tool.id] || 0;
          return (
            <button
              className={`tool-button ${selectedToolId === tool.id ? "selected" : ""}`}
              disabled={left > 0}
              key={tool.id}
              onClick={() => onUseTool(tool)}
              title={tool.effectText}
              type="button"
            >
              <span>
                <img alt="" src={spriteAssets.icons[tool.id]} />
              </span>
              <strong>{tool.name}</strong>
              <small>{left > 0 ? `${Math.ceil(left)}秒` : tool.effectText}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function CardButton({
  card,
  cooldown,
  disabled,
  selected,
  onClick
}: {
  card: GameCard;
  cooldown: number;
  disabled: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`game-card ${card.type} ${selected ? "selected" : ""}`}
      disabled={disabled}
      onClick={onClick}
      title={card.imagePrompt}
      type="button"
    >
      <span className="card-badge">{card.type === "thought" ? "放置" : "装备"}</span>
      <span className="card-icon">
        {card.type === "equipment" && card.isCustom && !card.customImageUrl ? (
          <i className="card-text-thumb">{card.name.slice(0, 2)}</i>
        ) : (
          <img
            alt=""
            src={
              card.type === "equipment" && card.customImageUrl
                ? card.customImageUrl
                : spriteAssets.icons[card.id as keyof typeof spriteAssets.icons] || spriteAssets.icons.suit_navy || spriteAssets.icons.polite_bowtie
            }
          />
        )}
      </span>
      <strong>{card.name}</strong>
      <small>{cooldown > 0 ? `冷却 ${Math.ceil(cooldown)}秒` : card.effectText}</small>
      <em>{card.cost}</em>
    </button>
  );
}
