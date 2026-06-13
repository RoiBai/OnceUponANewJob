import type { LevelContent } from "../types";
import { spriteAssets } from "../data/spriteAssets";

type Props = {
  level: LevelContent;
  onStart: () => void;
};

export function TutorialScreen({ level, onStart }: Props) {
  const steps = tutorialSteps(level);
  return (
    <main className={`tutorial-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <section className="paper-card tutorial-card">
        <p className="eyebrow">玩法说明</p>
        <h1>{level.subtitle}</h1>
        <div className="learning-goal-strip">
          <span>本关练习</span>
          <b>{level.id === "witch-pharmacy" ? "把传闻、症状和用药事实分开。" : "把传闻、事实和本人经历分开。"}</b>
          <em>{level.id === "witch-pharmacy" ? "先问症状，再判断。" : "先听完，再判断。"}</em>
        </div>
        <div className="tutorial-steps">
          {steps.map((step) => (
            <article className={step.className} key={step.title}>
              <TutorialVisual kind={step.visual} level={level} />
              <h2>{step.title}</h2>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
        <button className="primary-button" onClick={onStart} type="button">
          去穿{level.protagonist.workwearItemName}
        </button>
      </section>
    </main>
  );
}

function tutorialSteps(level: LevelContent) {
  const pharmacy = level.id === "witch-pharmacy";
  return [
    {
      title: pharmacy ? "穿上白大褂" : "穿上工作服",
      text: pharmacy ? "先练一次回应节奏，也让患者知道她认真开药房。" : "先练一次接线节奏，也让客户看见他认真上岗。",
      className: "tutorial-equip",
      visual: "equip"
    },
    {
      title: pharmacy ? "识别病症和传闻" : "识别偏见来源",
      text: pharmacy ? "看清大家怕的是药锅、尖帽，还是不懂药方。" : "看清大家怕的是牙、低音，还是旧故事。",
      className: "tutorial-issue",
      visual: "issue"
    },
    {
      title: pharmacy ? "制作药房信息" : "制作真实信息",
      text: pharmacy ? "把药草事实写成公告、传单或短信，放到队伍前。" : "把事实写成公告栏、传单或短信，放到路线前。",
      className: "tutorial-prep",
      visual: "prep"
    },
    {
      title: pharmacy ? "患者停下阅读" : "客户停下阅读",
      text: pharmacy ? "小动物会先看药房说明，再重新考虑巫婆奶奶。" : "小动物会带着原本想法停下，再重新判断。",
      className: "tutorial-read",
      visual: "read"
    },
    {
      title: pharmacy ? "认真完成问诊" : "认真接住需求",
      text: pharmacy ? "按亮起字母完成问诊，别漏掉真正的症状。" : "按亮起字母完成复述，别漏掉客户真正的问题。",
      className: "tutorial-service",
      visual: "service"
    }
  ];
}

function TutorialVisual({ kind, level }: { kind: string; level: LevelContent }) {
  const pharmacy = level.id === "witch-pharmacy";
  if (kind === "issue") {
    return (
      <div className="tutorial-shot issue-shot">
        <img alt="" src={level.protagonist.casualSprite} />
        <span className="issue-bubble-demo one">{pharmacy ? "药锅像咒语" : "獠牙会吓人"}</span>
        <span className="issue-bubble-demo two">{pharmacy ? "黑猫被误会" : "低音被误会"}</span>
      </div>
    );
  }
  if (kind === "equip") {
    return (
      <div className="tutorial-shot equip-shot">
        <img alt="" src={level.protagonist.casualSprite} />
        <img alt="" className="tutorial-suit-preview" src={level.protagonist.workwearItemSprite} />
        <span>{level.protagonist.workwearItemName}</span>
        <span>按键换装</span>
      </div>
    );
  }
  if (kind === "read") {
    return (
      <div className="tutorial-shot read-shot">
        <div className="mini-board">{pharmacy ? "药方写清用量" : "热线训练合格"}</div>
        <img alt="" src={pharmacy ? spriteAssets.visitors.frogPatient : spriteAssets.visitors.rabbit} />
        <p>{pharmacy ? "青蛙阅读中" : "兔妈妈阅读中"}</p>
      </div>
    );
  }
  if (kind === "service") {
    return (
      <div className="tutorial-shot service-shot">
        <b>{level.boardCopy.counterTitle}</b>
        <span>a</span>
        <span>s</span>
        <span>d</span>
        <span>j</span>
        <span>k</span>
        <small>5 个键 · 7 秒</small>
      </div>
    );
  }
  return (
    <div className="tutorial-shot prep-shot">
      <div className="mini-flyer">{pharmacy ? "传单：先看症状" : "传单：先听完再判断"}</div>
      <div className="mini-sms">{pharmacy ? "短信：先量体温" : "短信：先说问题"}</div>
      <div className="mini-board">{pharmacy ? "药房公告：药草有记录" : "科普时间：狼牙会自然换新"}</div>
    </div>
  );
}
