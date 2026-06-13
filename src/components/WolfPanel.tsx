import type { EquipmentCard, LevelContent, WolfStats } from "../types";
import { WolfSprite } from "./PixelSprite";

type Props = {
  stats: WolfStats;
  level: LevelContent;
  selectedEquipment?: EquipmentCard;
  equippedClasses: string[];
  customLayers: EquipmentCard[];
  equippedNames: string[];
  bubble?: string;
  statusMessage: string;
  highlighted: boolean;
  shaken: boolean;
  onUseEquipment: () => void;
};

const statRows: Array<[keyof WolfStats, string]> = [
  ["appearanceAffinity", "外表亲和"],
  ["voiceWarmth", "声音温和"],
  ["professionalism", "专业度"]
];

export function WolfPanel({
  stats,
  level,
  selectedEquipment,
  equippedClasses,
  customLayers,
  equippedNames,
  bubble,
  statusMessage,
  highlighted,
  shaken,
  onUseEquipment
}: Props) {
  return (
    <aside className={`wolf-panel ${highlighted ? "target-glow-blue" : ""} ${shaken ? "target-shake" : ""}`}>
      <div className="panel-title">
        <span>{level.protagonist.panelTitle}</span>
        <small>{selectedEquipment ? `点击装备：${selectedEquipment.name}` : level.protagonist.trialStatus}</small>
      </div>
      <div className="advisor-note">
        <b>柴犬顾问</b>
        <span>{statusMessage}</span>
      </div>
      <button className="wolf-desk" onClick={onUseEquipment} type="button">
        {bubble ? <div className="wolf-bubble">“{bubble}”</div> : null}
        <WolfSprite
          ariaLabel={level.protagonist.name}
          customLayers={customLayers}
          equippedClasses={equippedClasses}
          mood="working"
          protagonist={level.protagonist.key}
          speaking={Boolean(bubble)}
        />
        <div className="desk-phone" />
      </button>
      <div className="equipped-list">
        {equippedNames.length ? equippedNames.map((name) => <span key={name}>{name}</span>) : <span>暂无装备</span>}
      </div>
      <div className="wolf-stats">
        {statRows.map(([key, label]) => (
          <div className="stat-row" key={key}>
            <span>{label}</span>
            <strong>{stats[key]}</strong>
            <i className="good">
              <b style={{ width: `${stats[key]}%` }} />
            </i>
          </div>
        ))}
      </div>
    </aside>
  );
}
