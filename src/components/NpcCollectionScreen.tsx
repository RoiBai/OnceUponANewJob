import { ArrowLeft, Lock, Smartphone } from "lucide-react";
import { spriteAssets } from "../data/spriteAssets";
import type { LevelContent } from "../types";

type Props = {
  levels: LevelContent[];
  unlockedIds: string[];
  onBack: () => void;
  onOpenPhone: (levelId?: string, visitorId?: string) => void;
};

export function NpcCollectionScreen({ levels, unlockedIds, onBack, onOpenPhone }: Props) {
  const totalVisitors = levels.reduce((sum, level) => sum + level.visitors.length, 0);

  return (
    <main className="collection-screen">
      <header className="collection-header">
        <div>
          <p className="eyebrow">事务所档案柜</p>
          <h1>角色档案</h1>
          <p>
            已解锁故事 {unlockedIds.length}/{totalVisitors}。只有把客户接待到最后，他才会把真正的心事贴进档案。
          </p>
        </div>
        <div className="collection-actions">
          <button className="primary-button" disabled={!unlockedIds.length} onClick={() => onOpenPhone()} type="button">
            <Smartphone size={17} />
            森林手机
          </button>
          <button className="secondary-button" onClick={onBack} type="button">
            <ArrowLeft size={17} />
            回到前台
          </button>
        </div>
      </header>

      {levels.map((level) => (
        <section className="collection-level-group" key={level.id}>
          <div className="collection-level-title">
            <span>{level.chapter}</span>
            <b>{level.protagonist.jobTitle}</b>
            <em>
              {level.visitors.filter((visitor) => unlockedIds.includes(visitor.id)).length}/{level.visitors.length}
            </em>
          </div>

          <div className="collection-grid">
            {level.visitors.map((visitor) => {
              const unlocked = unlockedIds.includes(visitor.id);
              const src = spriteAssets.visitors[visitor.className as keyof typeof spriteAssets.visitors];
              return (
                <article className={`npc-card ${unlocked ? "unlocked" : "locked"}`} key={visitor.id}>
                  <div className="npc-portrait">
                    {unlocked ? <img alt="" src={src} /> : <Lock size={34} />}
                  </div>
                  <div className="npc-info">
                    <strong>{unlocked ? visitor.name : "还没聊完的客户"}</strong>
                    <small>{unlocked ? visitor.line : "完成接待后公开"}</small>
                  </div>
                  {unlocked ? (
                    <>
                      <p>{visitor.fact}</p>
                      <div className="npc-tags">
                        <em>{focusLabel(visitor.focus, level.id)}</em>
                        <em>{paceLabel(visitor.speed)}</em>
                        <em>耐心 {visitor.patience}秒</em>
                        <em>{level.id === "witch-pharmacy" ? "疑虑" : "偏见"} {visitor.initialBias}</em>
                      </div>
                      <small className="npc-story">秘密：{visitor.secret || visitor.story[0]}</small>
                      <button className="npc-phone-button" onClick={() => onOpenPhone(level.id, visitor.id)} type="button">
                        <Smartphone size={14} />
                        发消息
                      </button>
                    </>
                  ) : (
                    <>
                      <p>他还没有把自己的事讲完。</p>
                      <div className="npc-tags">
                        <em>秘密未分享</em>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}

function focusLabel(focus: string, levelId: string) {
  const labels: Record<string, string> = levelId === "witch-pharmacy"
    ? {
        appearance: "怕药房样子",
        voice: "要温和问诊",
        efficiency: "要快分诊",
        evidence: "要看药方",
        comfort: "要安抚"
      }
    : {
        appearance: "怕外表",
        voice: "怕声音",
        efficiency: "要效率",
        evidence: "要证据",
        comfort: "要安抚"
      };
  return labels[focus] || "要沟通";
}

function paceLabel(speed: number) {
  if (speed <= 2.6) return "慢慢走";
  if (speed >= 4.6) return "跑得快";
  if (speed >= 4.1) return "脚步急";
  return "正常节奏";
}
