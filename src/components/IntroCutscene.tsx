import { BookOpen, Briefcase, ClipboardCheck, Coffee, MessageCircle, PhoneCall, Sparkles } from "lucide-react";
import type { LevelContent } from "../types";
import { spriteAssets } from "../data/spriteAssets";
import { useState } from "react";

type Props = {
  level: LevelContent;
  onNext: () => void;
};

type DialogueLine = {
  speaker: "wolf" | "shiba";
  text: string;
  dutyCard?: boolean;
};

type EducationProp = {
  id: string;
  title: string;
  label: string;
  text: string;
  className: string;
  icon: typeof BookOpen;
};

const educationProps: EducationProp[] = [
  {
    id: "storybook",
    title: "旧童话书",
    label: "旧传闻样本",
    text: "书里写过的事，只能当线索，不能直接当证据。",
    className: "storybook-prop",
    icon: BookOpen
  },
  {
    id: "tea",
    title: "倾听茶",
    label: "先让对方坐下",
    text: "紧张的人先被听见，才愿意把事情讲清楚。",
    className: "tea-prop",
    icon: Coffee
  },
  {
    id: "fact",
    title: "事实便签",
    label: "把判断分开",
    text: "事实、传闻、感受，要分开放在桌上看。",
    className: "fact-prop",
    icon: ClipboardCheck
  },
  {
    id: "reply",
    title: "复述话筒",
    label: "接住关键词",
    text: "好接线员会先复述需求，再给下一步。",
    className: "reply-prop",
    icon: MessageCircle
  }
];

const wolfDialogue: DialogueLine[] = [
  { speaker: "shiba", text: "欢迎。伞可以放门边。" },
  { speaker: "wolf", text: "我……可以坐这里吗？" },
  { speaker: "shiba", text: "当然。茶还热，我先倒一杯。" },
  { speaker: "wolf", text: "谢谢。我很久没被请进屋了。" },
  { speaker: "wolf", text: "他们一看到我的牙，就把门缝合上。" },
  { speaker: "wolf", text: "有孩子还会背童话里的句子。" },
  { speaker: "wolf", text: "好像只要故事里写过，我就永远改不了。" },
  { speaker: "wolf", text: "我知道那些故事。可我不是那样生活的。" },
  { speaker: "shiba", text: "旧故事很响，容易盖住本人说话。" },
  { speaker: "shiba", text: "我们这里先听本人说。" },
  { speaker: "shiba", text: "先分清：传闻、事实、你的经历。" },
  { speaker: "shiba", text: "你想找怎样的工作？" },
  { speaker: "wolf", text: "普通一点，稳定一点。" },
  { speaker: "wolf", text: "最好能帮上忙，不只是证明我不坏。" },
  { speaker: "shiba", text: "那你平时喜欢做什么？" },
  { speaker: "wolf", text: "我喜欢听别人讲事情。" },
  { speaker: "wolf", text: "迷路、吵架、丢东西，我都想帮忙理一理。" },
  { speaker: "wolf", text: "可是他们听见我的低音，就先紧张了。" },
  { speaker: "shiba", text: "那就练三件事：听完、复述、再建议。" },
  { speaker: "wolf", text: "如果他们害怕，我可以慢一点说。" },
  { speaker: "shiba", text: "那我们换个开始方式。" },
  { speaker: "shiba", text: "森林便民热线，先隔着电话听需求。" },
  { speaker: "shiba", text: "你不用吼，也不用急着解释自己。" },
  { speaker: "shiba", text: "这份工作要做这些事。", dutyCard: true },
  { speaker: "wolf", text: "我想试试。哪怕从试岗开始。" },
  { speaker: "shiba", text: "好。我们先把第一印象准备好。" }
];

const witchDialogue: DialogueLine[] = [
  { speaker: "shiba", text: "欢迎。药草篮可以放桌边。" },
  { speaker: "wolf", text: "我……不会吓到大家吗？" },
  { speaker: "shiba", text: "先坐下，我给你倒杯茶。" },
  { speaker: "wolf", text: "谢谢。我很久没被这样请进屋了。" },
  { speaker: "wolf", text: "童话里总说我嫉妒公主。" },
  { speaker: "wolf", text: "还说我的锅里煮着坏主意。" },
  { speaker: "wolf", text: "可我只是喜欢读药草书。" },
  { speaker: "wolf", text: "我的黑猫也只是喜欢晒太阳。" },
  { speaker: "shiba", text: "旧故事很会吓人。" },
  { speaker: "shiba", text: "但药方要看事实。" },
  { speaker: "shiba", text: "我们先分清：传闻、症状、记录。" },
  { speaker: "shiba", text: "你平时最喜欢做什么？" },
  { speaker: "wolf", text: "我喜欢给药草分类。" },
  { speaker: "wolf", text: "也喜欢照顾生病的小动物。" },
  { speaker: "wolf", text: "可是他们看到尖帽子，就先退后。" },
  { speaker: "shiba", text: "那你适合试试森林药房。" },
  { speaker: "shiba", text: "药剂师要先问症状，再说明用量。" },
  { speaker: "shiba", text: "还要告诉大家什么时候复诊。" },
  { speaker: "shiba", text: "这份工作要做这些事。", dutyCard: true },
  { speaker: "wolf", text: "如果能帮他们好起来，我想试试。" },
  { speaker: "shiba", text: "好。先换上白大褂。" }
];

export function IntroCutscene({ level, onNext }: Props) {
  const [index, setIndex] = useState(0);
  const [activePropId, setActivePropId] = useState(educationProps[0].id);
  const [discovered, setDiscovered] = useState<string[]>([]);
  const dialogue = level.id === "witch-pharmacy" ? witchDialogue : wolfDialogue;
  const current = dialogue[index];
  const done = index >= dialogue.length - 1;
  const activeProp = educationProps.find((item) => item.id === activePropId) || educationProps[0];
  const ActiveIcon = activeProp.icon;

  function advance() {
    if (done) {
      onNext();
      return;
    }
    setIndex((value) => Math.min(dialogue.length - 1, value + 1));
  }

  function inspectProp(id: string) {
    setActivePropId(id);
    setDiscovered((items) => (items.includes(id) ? items : [...items, id]));
  }

  return (
    <main className={`intro-screen story-intro-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <div className="office-scene intro-office-expanded">
        <div className="office-window" />
        <div className="learning-prop-layer" aria-label="事务所道具">
          {educationProps.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeProp.id;
            const seen = discovered.includes(item.id);
            return (
              <button
                aria-pressed={active}
                className={`education-prop ${item.className} ${active ? "active" : ""} ${seen ? "seen" : ""}`}
                key={item.id}
                onClick={() => inspectProp(item.id)}
                type="button"
              >
                <Icon size={18} />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
        <article className="learning-note-card">
          <div>
            <ActiveIcon size={17} />
            <b>{activeProp.label}</b>
          </div>
          <p>{activeProp.text}</p>
          <small>理解线索 {discovered.length}/{educationProps.length}</small>
        </article>
        <div className="advisor-sprite">
          {current.speaker === "shiba" ? (
            <div className="talk-bubble-set shiba-talk-set">
              <button className="character-talk-bubble" onClick={advance} type="button">
                <span>{current.text}</span>
              </button>
              <button className="next-line-tag" onClick={advance} type="button">
                {done ? "进入准备" : "下一句"}
              </button>
            </div>
          ) : null}
          <img alt="" src={spriteAssets.staff.shibaFrontdesk} />
        </div>
        <div className="intro-wolf">
          {current.speaker === "wolf" ? (
            <div className="talk-bubble-set wolf-talk-set">
              <button className="character-talk-bubble" onClick={advance} type="button">
                <span>{current.text}</span>
              </button>
              <button className="next-line-tag" onClick={advance} type="button">
                {done ? "进入准备" : "下一句"}
              </button>
            </div>
          ) : null}
          <img alt="" src={level.protagonist.casualSprite} />
        </div>

        {current.dutyCard ? (
          <article className="job-duty-card">
            <p className="eyebrow">工作职责卡</p>
            <h2>{level.protagonist.jobTitle}</h2>
            <ul>
              {level.jobRequirements.slice(0, 4).map((item, itemIndex) => {
                const Icon = itemIndex === 0 ? PhoneCall : itemIndex === 1 ? Briefcase : itemIndex === 2 ? Sparkles : ClipboardCheck;
                return (
                  <li key={item}>
                    <Icon size={15} /> {item}
                  </li>
                );
              })}
            </ul>
          </article>
        ) : null}

        <div className="office-table" />
      </div>
    </main>
  );
}
