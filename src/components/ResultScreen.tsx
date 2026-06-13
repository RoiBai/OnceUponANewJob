import type { FocusKey, LevelContent, ResultSummary, SettlementEvaluation } from "../types";
import { spriteAssets } from "../data/spriteAssets";

type Props = {
  result: ResultSummary;
  level: LevelContent;
  evaluation?: SettlementEvaluation;
  loading?: boolean;
  bookLoading?: boolean;
  onOpenBook: () => void;
  onRestart: () => void;
};

const focusLabels: Record<FocusKey, string> = {
  appearance: "怕外表",
  voice: "怕声音",
  efficiency: "要效率",
  evidence: "要证据",
  comfort: "要安抚"
};

export function ResultScreen({ result, level, evaluation, loading = false, bookLoading = false, onOpenBook, onRestart }: Props) {
  const title =
    result.stars >= 3 ? "正式录用" : result.stars === 2 ? "进入复训" : result.stars === 1 ? "保留面试机会" : "本次未通过";
  const decision = loading
    ? title
    : result.stars === 0
      ? "暂不录用，欢迎重试。"
      : evaluation?.decision || title;
  const chatLines = loading ? [] : buildChatLines(result, level, evaluation);
  const socialVotes = result.weekProcess?.voteLines || [];
  const approveCount = socialVotes.length
    ? socialVotes.filter((line) => line.line.includes("同意")).length
    : result.served.filter((visitor) => visitor.score >= 65).length;
  const rejectCount = socialVotes.length ? socialVotes.length - approveCount : Math.max(0, result.served.length - approveCount);
  const gotOffer = result.stars >= 2;
  const stageWolf = gotOffer ? level.protagonist.hiredSprite : level.protagonist.workSprite;

  return (
    <main className={`result-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <section className={`result-stage-card stage-stars-${result.stars}`}>
        <div className="stage-scene">
          <div className="stage-lights" />
          <div className="stage-curtain left" />
          <div className="stage-curtain right" />
          <div className="decision-paper stage-decision">
            <b>最终决定</b>
            <span>{decision}</span>
          </div>
          <img alt="" className={`stage-wolf ${gotOffer ? "hired" : "not-hired"}`} src={stageWolf} />
          <div className="stage-stars" aria-label={`${result.stars}星`}>
            {[1, 2, 3].map((star) => (
              <span className={star <= result.stars ? "active" : ""} key={star}>★</span>
            ))}
          </div>
        </div>

        <aside className="settlement-chat">
          <div className="chat-header">
            <div>
              <p className="eyebrow">{level.boardCopy.resultGroupTitle}</p>
              <h1>{title}</h1>
            </div>
            <strong>{result.averageScore}分</strong>
          </div>

          <div className="chat-scroll">
            {loading ? (
              <article className="chat-message loading-message">
                <img alt="" src={spriteAssets.staff.shibaFrontdesk} />
                <div>
                  <b>柴犬前台</b>
                  <p>{level.id === "witch-pharmacy" ? "正在整理药房评审意见..." : "正在整理群聊和森林传闻..."}</p>
                </div>
              </article>
            ) : (
              chatLines.map((item, index) => (
                <article className="chat-message" key={`${item.speaker}-${index}`} style={{ animationDelay: `${index * 0.28}s` }}>
                  <img alt="" src={item.avatar} />
                  <div>
                    <b>{item.speaker}</b>
                    <p>{item.line}</p>
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="vote-panel">
            <b>{result.weekProcess ? "第五天夜晚：是否同意留下？" : "是否同意继续试岗？"}</b>
            <div className="vote-row">
              <span style={{ width: `${approveCount + rejectCount ? (approveCount / (approveCount + rejectCount)) * 100 : 0}%` }} />
            </div>
            <small>同意 {approveCount} · 暂缓 {rejectCount}</small>
          </div>

          <div className="result-metrics compact">
            <span>{result.weekProcess ? `${result.weekProcess.days.length} 天试岗` : `${result.served.length} 位客户`}</span>
            <span>{result.bestCardName || "无"} 最有效</span>
            <span>成绩已写入本次 cookie</span>
          </div>

          <div className="result-actions">
            <button className="primary-button" onClick={onOpenBook} type="button">
              {bookLoading ? "新童话正在写..." : "翻开教育童话"}
            </button>
            <button className="secondary-button" onClick={onRestart} type="button">
              重新试岗
            </button>
          </div>
        </aside>
      </section>
    </main>
  );
}

function buildChatLines(result: ResultSummary, level: LevelContent, evaluation?: SettlementEvaluation) {
  const weekVotes = result.weekProcess?.voteLines?.length
    ? result.weekProcess.voteLines.map((item) => ({
        speaker: item.speaker,
        line: item.line,
        avatar: spriteAssets.visitors[item.className as keyof typeof spriteAssets.visitors] || spriteAssets.visitors.rabbit
      }))
    : [];
  const roundtable = weekVotes.length
    ? weekVotes
    : evaluation?.roundtable?.length
    ? evaluation.roundtable.map((item) => ({
        speaker: item.speaker,
        line: item.line,
        avatar: spriteAssets.visitors[item.className as keyof typeof spriteAssets.visitors] || spriteAssets.visitors.rabbit
      }))
    : result.served.slice(0, 6).map((visitor) => ({
        speaker: visitor.shortName || visitor.name,
        line: visitor.score >= 70 ? `${visitor.serviceLabel || "接待"}让我安心些。` : `我还在犹豫，${focusLabel(visitor.focus)}。`,
        avatar: spriteAssets.visitors[visitor.className as keyof typeof spriteAssets.visitors] || spriteAssets.visitors.rabbit
      }));

  return [
    ...roundtable,
    { speaker: "招聘官", line: evaluation?.recruiter || "我们把意见收齐了。", avatar: spriteAssets.staff.shibaFrontdesk },
    { speaker: level.protagonist.name, line: evaluation?.wolf || "谢谢大家愿意听完。", avatar: level.protagonist.workSprite }
  ];
}

function focusLabel(focus?: FocusKey) {
  return focus ? focusLabels[focus] : "还想再观察";
}
