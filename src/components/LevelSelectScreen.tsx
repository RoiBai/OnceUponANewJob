import { Lock, Sparkles } from "lucide-react";
import type { LevelContent } from "../types";

type Props = {
  levels: LevelContent[];
  bestStarsByLevel: Record<string, number>;
  onSelect: (levelId: string) => void;
  onCollection: () => void;
};

export function LevelSelectScreen({ levels, bestStarsByLevel, onSelect, onCollection }: Props) {
  return (
    <main className="level-select-screen">
      <section className="level-select-copy">
        <p className="eyebrow">案件册</p>
        <h1>今天接待谁？</h1>
        <p>这里不急着下结论。先听来访者怎么说，再替他们找一份能被认真看见的工作。</p>
        <button className="secondary-button collection-shortcut" onClick={onCollection} type="button">
          查看角色档案
        </button>
      </section>

      <section className="level-card-row" aria-label="关卡列表">
        {levels.map((level) => {
          const bestStars = bestStarsByLevel[level.id] || 0;
          return (
            <button className="case-card active" key={level.id} onClick={() => onSelect(level.id)} type="button">
              <span className="case-tag">{level.levelCard.tag}</span>
              <img alt="" src={level.protagonist.casualSprite} />
              <div className="case-description">
                <strong>{level.levelCard.title}</strong>
                <p>{level.levelCard.description}</p>
                <p>{level.levelCard.practice}</p>
                <em>{level.levelCard.archiveNote}</em>
              </div>
              <span className="case-best-stars" aria-label={`最高纪录 ${bestStars} 星`}>
                最高纪录
                {[1, 2, 3].map((star) => (
                  <b className={star <= bestStars ? "active" : ""} key={star}>★</b>
                ))}
              </span>
              <span className="case-action">
                <Sparkles size={16} />
                打开档案
              </span>
            </button>
          );
        })}

        <article className="case-card locked">
          <span className="case-tag">第三关</span>
          <div className="locked-pixel-card">
            <Lock size={34} />
          </div>
          <strong>海边合唱团</strong>
          <p>档案还锁在抽屉里。</p>
          <em>未解锁</em>
        </article>
      </section>
    </main>
  );
}
