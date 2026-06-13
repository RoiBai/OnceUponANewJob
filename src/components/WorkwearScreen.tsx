import { useEffect, useMemo, useState } from "react";
import { spriteAssets } from "../data/spriteAssets";
import type { LevelContent } from "../types";

type Props = {
  level: LevelContent;
  onComplete: () => void;
};

const letters = "asdfjkl";

export function WorkwearScreen({ level, onComplete }: Props) {
  const sequence = useMemo(
    () => Array.from({ length: 5 }, () => letters[Math.floor(Math.random() * letters.length)]),
    []
  );
  const [index, setIndex] = useState(0);
  const completed = index >= sequence.length;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (/^[a-z]$/i.test(event.key)) advance(event.key.toLowerCase());
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [completed, index, sequence]);

  function advance(key: string) {
    if (completed) return;
    const expected = sequence[index];
    setIndex((value) => (key === expected ? value + 1 : Math.max(0, value - 1)));
  }

  return (
    <main className={`workwear-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <section className="workwear-card">
        <div className="workwear-stage">
          <img alt="" className="workwear-shiba" src={spriteAssets.staff.shibaFrontdesk} />
          <div className="workwear-speech">
            <b>准备工作第一步：</b>
            <span>穿上工作服！</span>
          </div>
          <img alt="" className={`workwear-wolf ${completed ? "suited" : ""}`} src={completed ? level.protagonist.workSprite : level.protagonist.casualSprite} />
          <div className={`workwear-suit ${completed ? "hidden" : ""}`}>
            <img alt="" src={level.protagonist.workwearItemSprite} />
            <span>{level.protagonist.workwearItemName}</span>
          </div>
        </div>

        <div className="workwear-rhythm">
          <strong>{completed ? "工作服穿好了" : "按亮起的字母"}</strong>
          <div>
            {sequence.map((letter, letterIndex) => (
              <button
                className={`${letterIndex < index ? "hit" : ""} ${letterIndex === index ? "active" : ""}`}
                disabled={completed}
                key={`${letter}-${letterIndex}`}
                onClick={() => advance(letter)}
                type="button"
              >
                {letter}
              </button>
            ))}
          </div>
          <p>{completed ? `从现在开始，试岗时${level.protagonist.shortName}会穿上${level.protagonist.workwearItemName}。` : "这就是后面小游戏的基本输入方式。"}</p>
          <button className="primary-button" disabled={!completed} onClick={onComplete} type="button">
            进入准备
          </button>
        </div>
      </section>
    </main>
  );
}
