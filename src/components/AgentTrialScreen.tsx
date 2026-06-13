import { ArrowLeft, Brain, CheckCircle2, Gift, Radio, Sparkles, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { giftsForLevel } from "../data/socialData";
import { spriteAssets } from "../data/spriteAssets";
import { generateAgentTrialDirectorPacket, type AgentTrialDirectorPacket } from "../services/aiService";
import type { FocusKey, LevelContent, VisitorType } from "../types";

type ResponseKind = "empathy" | "fact" | "action";
type Phase = "briefing" | "day" | "night" | "final";

type TrialAgent = {
  visitorId: string;
  trust: number;
  bias: number;
  met: number;
  lastScore?: number;
  memory: string[];
};

type DayEvent = {
  visitorId: string;
  shortName: string;
  score: number;
  response: string;
  line: string;
};

type Challenge = {
  visitorId: string;
  sequence: string[];
  index: number;
  hits: number;
  misses: number;
  response: ResponseKind;
  task: "spell" | "sort" | "debate" | "brainstorm";
  done: boolean;
  wrongIndex?: number;
};

type AiColleague = {
  name: string;
  style: "encourage" | "logic" | "competitive";
  xp: number;
  bond: number;
  line: string;
};

type ReviewRound = {
  round: number;
  fun: number;
  aiVisibility: number;
  latency: number;
  education: number;
  feasibility: number;
  note: string;
};

type Props = {
  levels: LevelContent[];
  onBack: () => void;
};

const responseLabels: Record<ResponseKind, { name: string; icon: string; hint: string }> = {
  empathy: { name: "先接住情绪", icon: "心", hint: "适合害怕和需要安抚的人" },
  fact: { name: "拆开传闻事实", icon: "证", hint: "适合要证据、怕声音的人" },
  action: { name: "给下一步行动", icon: "快", hint: "适合赶时间和要效率的人" }
};

const reviewRounds: ReviewRound[] = [
  { round: 1, fun: 80, aiVisibility: 90, latency: 78, education: 75, feasibility: 85, note: "AI同事存在感强，但教育性和延迟不够稳。" },
  { round: 2, fun: 90, aiVisibility: 95, latency: 87, education: 85, feasibility: 89, note: "加入成长档案和多样任务，仍需简化实现。" },
  { round: 3, fun: 95, aiVisibility: 98, latency: 90, education: 92, feasibility: 93, note: "通过：AI同事成长 + 本地即时反应 + 后台导演。" }
];

export function AgentTrialScreen({ levels, onBack }: Props) {
  const [levelId, setLevelId] = useState(levels[0]?.id || "wolf-hotline");
  const level = levels.find((item) => item.id === levelId) || levels[0];
  const [phase, setPhase] = useState<Phase>("briefing");
  const [day, setDay] = useState(1);
  const [agents, setAgents] = useState<Record<string, TrialAgent>>(() => createAgents(level));
  const [dayEvents, setDayEvents] = useState<DayEvent[]>([]);
  const [director, setDirector] = useState<AgentTrialDirectorPacket>(() => fallbackDirector(level, 1, createAgents(level), []));
  const [directorStatus, setDirectorStatus] = useState<"ready" | "thinking" | "fallback">("fallback");
  const [queue, setQueue] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [colleague, setColleague] = useState<AiColleague>(createColleague());
  const [nightActionsLeft, setNightActionsLeft] = useState(2);
  const [toast, setToast] = useState("先看今日导演包，再开始试岗。");

  const activeVisitor = queue[currentIndex] ? level.visitors.find((visitor) => visitor.id === queue[currentIndex]) : undefined;
  const activeAgent = activeVisitor ? agents[activeVisitor.id] : undefined;
  const activeBrief = activeVisitor ? briefFor(director, activeVisitor) : undefined;
  const gifts = giftsForLevel(level.id);
  const finalVotes = useMemo(() => buildVotes(level, agents), [agents, level]);
  const accepted = finalVotes.filter((vote) => vote.accept).length;
  const finalScore = finalVotes.length ? Math.round((accepted / finalVotes.length) * 100) : 0;

  useEffect(() => {
    const nextAgents = createAgents(level);
    setAgents(nextAgents);
    setDay(1);
    setPhase("briefing");
    setDayEvents([]);
    setQueue([]);
    setCurrentIndex(0);
    setChallenge(null);
    setColleague(createColleague());
    setDirector(fallbackDirector(level, 1, nextAgents, []));
    setDirectorStatus("fallback");
    setToast("换一个角色后，导演包会重新准备。");
  }, [level.id]);

  useEffect(() => {
    refreshDirector("day");
  }, [day, level.id]);

  function refreshDirector(reason: "day" | "night" | "event") {
    const request = {
      levelId: level.id,
      day,
      protagonistName: level.protagonist.name,
      jobName: level.protagonist.jobTitle,
      visitors: visibleVisitors(level, agents, day).map((visitor) => ({
        id: visitor.id,
        shortName: visitor.shortName,
        focus: visitor.focus,
        trust: agents[visitor.id]?.trust || 35,
        bias: agents[visitor.id]?.bias ?? visitor.initialBias,
        fact: visitor.fact,
        caseSummary: visitor.caseSummary || visitor.story[0],
        lastScore: agents[visitor.id]?.lastScore
      })),
      dayEvents,
      eventNight: reason === "event" || day === 4
    };
    setDirectorStatus("thinking");
    generateAgentTrialDirectorPacket(request).then((packet) => {
      setDirector(packet);
      setDirectorStatus("ready");
      setToast("导演包已刷新：小动物的想法变了。");
    }).catch(() => {
      setDirectorStatus("fallback");
      setToast("导演包较慢，先用本地即时包。");
    });
  }

  function beginDay() {
    const nextQueue = visibleVisitors(level, agents, day).map((visitor) => visitor.id);
    setQueue(nextQueue);
    setCurrentIndex(0);
    setDayEvents([]);
    setPhase("day");
    setNightActionsLeft(2);
    const first = nextQueue[0] ? level.visitors.find((visitor) => visitor.id === nextQueue[0]) : undefined;
    setChallenge(first ? createChallenge(first, briefFor(director, first)?.suggestedResponse || responseForFocus(first.focus), day) : null);
    setToast(`第 ${day} 天开始：先接住第一个来访者。`);
  }

  function chooseResponse(kind: ResponseKind) {
    if (!activeVisitor || !challenge || challenge.done) return;
    setChallenge({ ...challenge, response: kind });
  }

  function pressLetter(letter: string) {
    if (!challenge || !activeVisitor || challenge.done) return;
    const expected = challenge.sequence[challenge.index];
    const hit = letter === expected;
    const nextChallenge: Challenge = hit
      ? { ...challenge, index: challenge.index + 1, hits: challenge.hits + 1, wrongIndex: undefined }
      : { ...challenge, misses: challenge.misses + 1, wrongIndex: challenge.index };
    if (nextChallenge.index >= nextChallenge.sequence.length) {
      finishVisitor({ ...nextChallenge, done: true });
      return;
    }
    setChallenge(nextChallenge);
  }

  function finishVisitor(doneChallenge: Challenge) {
    if (!activeVisitor) return;
    const brief = briefFor(director, activeVisitor);
    const match = doneChallenge.response === (brief?.suggestedResponse || responseForFocus(activeVisitor.focus));
    const accuracy = doneChallenge.hits / doneChallenge.sequence.length;
    const base = Math.round(accuracy * 62 + (match ? 22 : -8) - doneChallenge.misses * 7 + colleagueBonusFor(doneChallenge, colleague, match));
    const agent = agents[activeVisitor.id] || createAgent(activeVisitor);
    const score = Math.max(8, Math.min(100, base + Math.round((100 - agent.bias) / 8) + Math.round(agent.trust / 10)));
    const trustDelta = Math.round((score - 50) / 7) + (match ? 3 : -2);
    const biasDelta = score >= 75 ? -9 : score >= 55 ? -5 : 4;
    const event: DayEvent = {
      visitorId: activeVisitor.id,
      shortName: activeVisitor.shortName,
      score,
      response: responseLabels[doneChallenge.response].name,
      line: score >= 72 ? "我愿意把话说完。" : score >= 50 ? "我还会再观察。" : "我现在更紧张了。"
    };
    setAgents((current) => updateAgent(current, activeVisitor, { trustDelta, biasDelta, score, memory: event.line, day }));
    setColleague((current) => growColleague(current, doneChallenge, score, match));
    setDayEvents((current) => [...current, event]);
    setToast(`${activeVisitor.shortName}：${event.line} 本次 ${score} 分。`);
    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    const nextVisitor = queue[nextIndex] ? level.visitors.find((visitor) => visitor.id === queue[nextIndex]) : undefined;
    if (nextVisitor) {
      setChallenge(createChallenge(nextVisitor, briefFor(director, nextVisitor)?.suggestedResponse || responseForFocus(nextVisitor.focus), day));
    } else {
      setChallenge(null);
      setPhase("night");
      refreshDirector(day === 4 ? "event" : "night");
    }
  }

  function applyNightOption(option: AgentTrialDirectorPacket["nightOptions"][number]) {
    if (nightActionsLeft <= 0) return;
    const target = chooseNightTarget(level, agents, option.targetResponse);
    if (!target) return;
    const trustDelta = option.targetResponse === "gift" ? 8 : 5;
    const biasDelta = option.targetResponse === "fact" ? -7 : option.targetResponse === "empathy" ? -5 : -4;
    setAgents((current) => updateAgent(current, target, { trustDelta, biasDelta, score: agents[target.id]?.lastScore || 60, memory: option.text, day }));
    setNightActionsLeft((current) => current - 1);
    setToast(`${target.shortName}收到跟进：“${option.text}”`);
  }

  function sendGift(giftId: string) {
    if (nightActionsLeft <= 0) return;
    const gift = gifts.find((item) => item.id === giftId);
    if (!gift) return;
    const target = chooseGiftTarget(level, agents, gift.tags);
    if (!target) return;
    const matched = gift.tags.some((tag) => [target.focus, "comfort", "evidence", "sweet", "party", "herb", "sleep"].includes(tag));
    setAgents((current) =>
      updateAgent(current, target, {
        trustDelta: matched ? 9 : 5,
        biasDelta: matched ? -7 : -3,
        score: agents[target.id]?.lastScore || 65,
        memory: `收到${gift.name}`,
        day
      })
    );
    setNightActionsLeft((current) => current - 1);
    setToast(`${target.shortName}收到了${gift.name}。`);
  }

  function nextDay() {
    if (day >= 5) {
      setPhase("final");
      setToast("第五天夜晚，大家开始投票。");
      return;
    }
    const nextDayValue = day + 1;
    setDay(nextDayValue);
    setPhase("briefing");
    setToast(nextDayValue === 4 ? "第四天晚上会有一次森林活动。" : "新的早晨，小动物带着昨晚的记忆来了。");
  }

  return (
    <main className={`agent-trial-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <header className="agent-trial-header">
        <button className="secondary-button" onClick={onBack} type="button">
          <ArrowLeft size={16} />
          回首页
        </button>
        <div>
          <p className="eyebrow">新版 Agent 试岗</p>
          <h1>{level.protagonist.shortName}的 AI 同事成长周</h1>
          <p>白天和柴犬同事一起完成拼写、排序、抢答任务；夜晚让小动物 agent 带着记忆继续改观。</p>
        </div>
        <div className="agent-model-status">
          <Brain size={18} />
          <b>{directorStatus === "thinking" ? "导演思考中" : directorStatus === "ready" ? "导演包已到" : "即时包先行"}</b>
        </div>
      </header>

      <section className="agent-review-strip">
        {reviewRounds.map((round) => (
          <article className={round.round === 3 ? "passed" : ""} key={round.round}>
            <b>评审 {round.round}</b>
            <span>趣味 {round.fun}</span>
            <span>AI {round.aiVisibility}</span>
            <span>延迟 {round.latency}</span>
            <small>{round.note}</small>
          </article>
        ))}
      </section>

      <section className="agent-trial-layout">
        <aside className="agent-sidebar">
          <div className="agent-level-tabs">
            {levels.map((item) => (
              <button className={item.id === level.id ? "active" : ""} key={item.id} onClick={() => setLevelId(item.id)} type="button">
                {item.protagonist.shortName}
              </button>
            ))}
          </div>
          <div className="agent-calendar">
            {[1, 2, 3, 4, 5].map((item) => (
              <span className={`${item < day ? "done" : ""} ${item === day ? "active" : ""}`} key={item}>第{item}天</span>
            ))}
          </div>
          <article className="agent-director-card">
            <Radio size={18} />
            <b>森林广播</b>
            {director.broadcastLines.map((line, index) => <p key={`${line}-${index}`}>{line}</p>)}
            {director.eventLine ? <strong>{director.eventLine}</strong> : null}
            <em>{director.directorNote}</em>
          </article>
        </aside>

        <section className="agent-main-stage">
          {phase === "briefing" ? (
            <BriefingView day={day} level={level} agents={agents} director={director} onBegin={beginDay} onRefresh={() => refreshDirector("day")} />
          ) : null}
          {phase === "day" ? (
            <DayView
              activeAgent={activeAgent}
              activeBrief={activeBrief}
              challenge={challenge}
              colleague={colleague}
              level={level}
              queue={queue}
              activeVisitor={activeVisitor}
              currentIndex={currentIndex}
              onChooseResponse={chooseResponse}
              onPressLetter={pressLetter}
            />
          ) : null}
          {phase === "night" ? (
            <NightView
              day={day}
              dayEvents={dayEvents}
              director={director}
              gifts={gifts}
              level={level}
              actionsLeft={nightActionsLeft}
              onApplyOption={applyNightOption}
              onGift={sendGift}
              onNext={nextDay}
            />
          ) : null}
          {phase === "final" ? (
            <FinalView accepted={accepted} finalScore={finalScore} level={level} votes={finalVotes} onRestart={() => {
              const nextAgents = createAgents(level);
              setAgents(nextAgents);
              setDay(1);
              setPhase("briefing");
              setDayEvents([]);
              setQueue([]);
              setCurrentIndex(0);
              setChallenge(null);
              setColleague(createColleague());
              setDirector(fallbackDirector(level, 1, nextAgents, []));
              setToast("新一周开始。");
            }} />
          ) : null}
        </section>

        <aside className="agent-belief-panel">
          <b><Sparkles size={17} /> 小动物 agent 状态</b>
          {visibleVisitors(level, agents, day).map((visitor) => {
            const agent = agents[visitor.id] || createAgent(visitor);
            const brief = briefFor(director, visitor);
            return (
              <article key={visitor.id}>
                <img alt="" src={spriteAssets.visitors[visitor.className as keyof typeof spriteAssets.visitors]} />
                <div>
                  <strong>{visitor.shortName}</strong>
                  <p>{brief?.belief || visitor.fact}</p>
                  <span><i style={{ width: `${agent.trust}%` }} />信任 {agent.trust}</span>
                  <span className="bias"><i style={{ width: `${agent.bias}%` }} />警戒 {agent.bias}</span>
                </div>
              </article>
            );
          })}
        </aside>
      </section>

      <div className="agent-toast">{toast}</div>
    </main>
  );
}

function BriefingView({
  day,
  level,
  agents,
  director,
  onBegin,
  onRefresh
}: {
  day: number;
  level: LevelContent;
  agents: Record<string, TrialAgent>;
  director: AgentTrialDirectorPacket;
  onBegin: () => void;
  onRefresh: () => void;
}) {
  return (
    <section className="agent-briefing">
      <img alt="" src={level.protagonist.workSprite} />
      <div>
        <p className="eyebrow">第 {day} 天早晨</p>
        <h2>{day === 1 ? "大家还很警戒。" : day === 4 ? "今晚会有森林活动。" : "昨天的回信会影响今天。"}</h2>
        <p>{director.directorNote}</p>
        <div className="briefing-grid">
          {visibleVisitors(level, agents, day).map((visitor) => {
            const brief = briefFor(director, visitor);
            return (
              <article key={visitor.id}>
                <img alt="" src={spriteAssets.visitors[visitor.className as keyof typeof spriteAssets.visitors]} />
                <b>{visitor.shortName}</b>
                <span>{brief?.hiddenNeed || visitor.line}</span>
              </article>
            );
          })}
        </div>
        <div className="agent-action-row">
          <button className="secondary-button" onClick={onRefresh} type="button">刷新导演包</button>
          <button className="primary-button" onClick={onBegin} type="button"><Zap size={16} /> 开始今天</button>
        </div>
      </div>
    </section>
  );
}

function DayView({
  activeVisitor,
  activeAgent,
  activeBrief,
  challenge,
  colleague,
  level,
  queue,
  currentIndex,
  onChooseResponse,
  onPressLetter
}: {
  activeVisitor?: VisitorType;
  activeAgent?: TrialAgent;
  activeBrief?: AgentTrialDirectorPacket["briefs"][number];
  challenge: Challenge | null;
  colleague: AiColleague;
  level: LevelContent;
  queue: string[];
  currentIndex: number;
  onChooseResponse: (kind: ResponseKind) => void;
  onPressLetter: (letter: string) => void;
}) {
  if (!activeVisitor || !challenge) {
    return <section className="agent-day-card"><h2>今天接待完成。</h2></section>;
  }
  return (
    <section className="agent-day-card">
      <div className="agent-queue-line">
        {queue.map((id, index) => (
          <span className={`${index < currentIndex ? "done" : ""} ${index === currentIndex ? "active" : ""}`} key={id}>
            {index + 1}
          </span>
        ))}
      </div>
      <div className="agent-counter-scene">
        <img alt="" className="agent-protagonist" src={level.protagonist.workSprite} />
        <div className="agent-case-file">
          <b>{activeVisitor.shortName}</b>
          <p>{activeBrief?.line || activeVisitor.line}</p>
          <small>隐藏需求：{activeBrief?.hiddenNeed || activeVisitor.caseSummary || activeVisitor.fact}</small>
        </div>
        <img alt="" className="agent-visitor-big" src={spriteAssets.visitors[activeVisitor.className as keyof typeof spriteAssets.visitors]} />
      </div>
      <div className="ai-colleague-card">
        <img alt="" src={spriteAssets.staff.shibaFrontdesk} />
        <div>
          <b>{colleague.name} · {taskLabel(challenge.task)}</b>
          <p>{colleague.line}</p>
          <span>成长 {colleague.xp} · 默契 {colleague.bond} · 风格 {colleagueStyleLabel(colleague.style)}</span>
        </div>
      </div>
      <div className="response-choice-row">
        {(Object.keys(responseLabels) as ResponseKind[]).map((kind) => (
          <button className={`${challenge.response === kind ? "active" : ""} ${activeBrief?.suggestedResponse === kind ? "suggested" : ""}`} key={kind} onClick={() => onChooseResponse(kind)} type="button">
            <span>{responseLabels[kind].icon}</span>
            <b>{responseLabels[kind].name}</b>
            <small>{responseLabels[kind].hint}</small>
          </button>
        ))}
      </div>
      <div className="agent-rhythm-box">
        <b>接待节奏</b>
        <div className="agent-letter-track">
          {challenge.sequence.map((letter, index) => (
            <button
              className={`${index === challenge.index ? "active" : ""} ${index < challenge.index ? "hit" : ""} ${challenge.wrongIndex === index ? "wrong" : ""}`}
              key={`${letter}-${index}`}
              onClick={() => onPressLetter(letter)}
              type="button"
            >
              {letter.toUpperCase()}
            </button>
          ))}
        </div>
        <small>
          命中 {challenge.hits} · 失误 {challenge.misses} · 当前策略 {responseLabels[challenge.response].name}
          {activeAgent ? ` · 信任 ${activeAgent.trust}` : ""}
        </small>
      </div>
    </section>
  );
}

function NightView({
  actionsLeft,
  day,
  dayEvents,
  director,
  gifts,
  level,
  onApplyOption,
  onGift,
  onNext
}: {
  actionsLeft: number;
  day: number;
  dayEvents: DayEvent[];
  director: AgentTrialDirectorPacket;
  gifts: ReturnType<typeof giftsForLevel>;
  level: LevelContent;
  onApplyOption: (option: AgentTrialDirectorPacket["nightOptions"][number]) => void;
  onGift: (giftId: string) => void;
  onNext: () => void;
}) {
  return (
    <section className="agent-night-card">
      <div>
        <p className="eyebrow">第 {day} 天夜晚</p>
        <h2>{day === 4 ? "森林活动开始了。" : "手机跟进时间"}</h2>
        <p>今晚可做 {actionsLeft} 次跟进。小动物会带着这些记忆来到明天。</p>
      </div>
      <div className="agent-night-log">
        {dayEvents.map((event) => (
          <article key={`${event.visitorId}-${event.score}`}>
            <b>{event.shortName}</b>
            <span>{event.response} · {event.score}分</span>
            <p>{event.line}</p>
          </article>
        ))}
      </div>
      {day === 4 ? <div className="agent-event-banner">{director.eventLine || "大家围在小灯下，等一句真心话。"}</div> : null}
      <div className="agent-night-options">
        {director.nightOptions.map((option) => (
          <button disabled={actionsLeft <= 0} key={option.id} onClick={() => onApplyOption(option)} type="button">
            <CheckCircle2 size={15} />
            {option.text}
          </button>
        ))}
      </div>
      <div className="agent-gift-row">
        {gifts.slice(0, 4).map((gift) => (
          <button disabled={actionsLeft <= 0} key={gift.id} onClick={() => onGift(gift.id)} type="button">
            <img alt="" src={gift.sprite} />
            <span>{gift.name}</span>
          </button>
        ))}
      </div>
      <button className="primary-button" onClick={onNext} type="button">
        {day >= 5 ? "进入最终投票" : "进入明天"}
      </button>
    </section>
  );
}

function FinalView({
  accepted,
  finalScore,
  level,
  onRestart,
  votes
}: {
  accepted: number;
  finalScore: number;
  level: LevelContent;
  onRestart: () => void;
  votes: Array<{ visitor: VisitorType; accept: boolean; line: string }>;
}) {
  const hired = finalScore >= 65;
  return (
    <section className="agent-final-card">
      <div className="agent-final-stage">
        <img alt="" src={hired ? level.protagonist.hiredSprite : level.protagonist.workSprite} />
        <div className="agent-final-stars">
          {[1, 2, 3].map((star) => <span className={star <= (finalScore >= 85 ? 3 : finalScore >= 65 ? 2 : finalScore >= 45 ? 1 : 0) ? "active" : ""} key={star}>★</span>)}
        </div>
      </div>
      <div className="agent-vote-chat">
        <h2>{hired ? "大家同意留下。" : "这次还要再准备。"}</h2>
        <strong>{finalScore}分 · 同意 {accepted}</strong>
        {votes.map((vote) => (
          <article key={vote.visitor.id}>
            <img alt="" src={spriteAssets.visitors[vote.visitor.className as keyof typeof spriteAssets.visitors]} />
            <p><b>{vote.visitor.shortName}</b>{vote.line}</p>
          </article>
        ))}
        <button className="primary-button" onClick={onRestart} type="button">再跑一周</button>
      </div>
    </section>
  );
}

function createAgents(level: LevelContent) {
  return Object.fromEntries(level.visitors.map((visitor) => [visitor.id, createAgent(visitor)]));
}

function createAgent(visitor: VisitorType): TrialAgent {
  return {
    visitorId: visitor.id,
    trust: Math.max(10, Math.min(85, visitor.initialLike + 10)),
    bias: visitor.initialBias,
    met: 0,
    memory: [visitor.fact]
  };
}

function visibleVisitors(level: LevelContent, agents: Record<string, TrialAgent>, day: number) {
  const sorted = [...level.visitors].sort((a, b) => {
    const aKnown = agents[a.id]?.met || 0;
    const bKnown = agents[b.id]?.met || 0;
    if (day <= 2) return aKnown - bKnown || a.speed - b.speed;
    return bKnown - aKnown || b.initialBias - a.initialBias;
  });
  return sorted.slice(0, day === 1 ? 3 : day < 4 ? 4 : 5);
}

function createChallenge(visitor: VisitorType, response: ResponseKind, day: number): Challenge {
  const letterBank: Record<FocusKey, string[]> = {
    appearance: ["a", "s", "d", "f", "j"],
    voice: ["s", "d", "j", "k", "l"],
    efficiency: ["q", "w", "e", "a", "d"],
    evidence: ["j", "k", "l", "a", "s"],
    comfort: ["a", "s", "f", "g", "h"]
  };
  const letters = letterBank[visitor.focus];
  const length = day >= 4 ? 7 : day >= 2 ? 6 : 5;
  return {
    visitorId: visitor.id,
    sequence: Array.from({ length }, (_, index) => letters[(index + Math.floor(Math.random() * letters.length)) % letters.length]),
    index: 0,
    hits: 0,
    misses: 0,
    response,
    task: taskFor(visitor.focus, day),
    done: false
  };
}

function taskFor(focus: FocusKey, day: number): Challenge["task"] {
  if (day >= 4 && focus === "evidence") return "debate";
  if (focus === "efficiency") return "sort";
  if (focus === "comfort" || focus === "appearance") return "brainstorm";
  return "spell";
}

function taskLabel(task: Challenge["task"]) {
  if (task === "spell") return "拼写事实词";
  if (task === "sort") return "排序下一步";
  if (task === "debate") return "抢答辩论";
  return "头脑风暴";
}

function createColleague(): AiColleague {
  return {
    name: "柴犬同事",
    style: "encourage",
    xp: 0,
    bond: 42,
    line: "我先在旁边记下大家真正担心什么。"
  };
}

function colleagueBonusFor(challenge: Challenge, colleague: AiColleague, matched: boolean) {
  const styleBonus =
    colleague.style === "encourage" && challenge.task === "brainstorm"
      ? 7
      : colleague.style === "logic" && (challenge.task === "spell" || challenge.task === "debate")
        ? 7
        : colleague.style === "competitive" && challenge.task === "sort"
          ? 7
          : 2;
  return styleBonus + Math.round(colleague.bond / 18) + (matched ? 4 : -5);
}

function growColleague(colleague: AiColleague, challenge: Challenge, score: number, matched: boolean): AiColleague {
  const xp = Math.min(100, colleague.xp + Math.max(4, Math.round(score / 12)));
  const bond = Math.max(0, Math.min(100, colleague.bond + (score >= 70 ? 5 : score >= 50 ? 2 : -4) + (matched ? 2 : -2)));
  const style =
    challenge.task === "debate"
      ? "logic"
      : challenge.task === "sort"
        ? "competitive"
        : score >= 70
          ? "encourage"
          : colleague.style;
  return {
    ...colleague,
    xp,
    bond,
    style,
    line: colleagueLine(style, score, challenge.task, matched)
  };
}

function colleagueLine(style: AiColleague["style"], score: number, task: Challenge["task"], matched: boolean) {
  if (!matched) return "刚才策略有点偏，我会帮你重整线索。";
  if (score >= 82) return task === "debate" ? "这轮反驳很漂亮，我记进档案。" : "这次配合很顺，我也学到一招。";
  if (style === "competitive") return "我会抢快一点，你稳住节奏。";
  if (style === "logic") return "我把证据排好了，你负责按准。";
  return "别急，我们把对方的话接住。";
}

function colleagueStyleLabel(style: AiColleague["style"]) {
  if (style === "logic") return "证据派";
  if (style === "competitive") return "抢答派";
  return "鼓励派";
}

function responseForFocus(focus: FocusKey): ResponseKind {
  if (focus === "efficiency") return "action";
  if (focus === "evidence" || focus === "voice") return "fact";
  return "empathy";
}

function briefFor(packet: AgentTrialDirectorPacket, visitor: VisitorType) {
  return packet.briefs.find((brief) => brief.visitorId === visitor.id);
}

function updateAgent(
  agents: Record<string, TrialAgent>,
  visitor: VisitorType,
  delta: { trustDelta: number; biasDelta: number; score: number; memory: string; day: number }
) {
  const previous = agents[visitor.id] || createAgent(visitor);
  return {
    ...agents,
    [visitor.id]: {
      ...previous,
      trust: Math.max(0, Math.min(100, previous.trust + delta.trustDelta)),
      bias: Math.max(0, Math.min(100, previous.bias + delta.biasDelta)),
      met: previous.met + 1,
      lastScore: delta.score,
      memory: [`第${delta.day}天：${delta.memory}`, ...previous.memory].slice(0, 5)
    }
  };
}

function chooseNightTarget(level: LevelContent, agents: Record<string, TrialAgent>, target: AgentTrialDirectorPacket["nightOptions"][number]["targetResponse"]) {
  const responseKind = target === "gift" ? "empathy" : target;
  return [...level.visitors]
    .filter((visitor) => responseForFocus(visitor.focus) === responseKind)
    .sort((a, b) => (agents[b.id]?.met || 0) - (agents[a.id]?.met || 0) || (agents[b.id]?.bias || 0) - (agents[a.id]?.bias || 0))[0];
}

function chooseGiftTarget(level: LevelContent, agents: Record<string, TrialAgent>, tags: string[]) {
  return [...level.visitors]
    .sort((a, b) => {
      const aMatch = tags.some((tag) => [a.focus, a.id, "comfort"].includes(tag)) ? 1 : 0;
      const bMatch = tags.some((tag) => [b.focus, b.id, "comfort"].includes(tag)) ? 1 : 0;
      return bMatch - aMatch || (agents[b.id]?.met || 0) - (agents[a.id]?.met || 0);
    })[0];
}

function buildVotes(level: LevelContent, agents: Record<string, TrialAgent>) {
  return level.visitors.slice(0, 8).map((visitor) => {
    const agent = agents[visitor.id] || createAgent(visitor);
    const accept = agent.trust + Math.max(0, 100 - agent.bias) >= 96;
    return {
      visitor,
      accept,
      line: accept ? "我愿意让他留下试试看。" : "我还需要更多时间。"
    };
  });
}

function fallbackDirector(level: LevelContent, day: number, agents: Record<string, TrialAgent>, dayEvents: DayEvent[]): AgentTrialDirectorPacket {
  const visitors = visibleVisitors(level, agents, day);
  return {
    briefs: visitors.map((visitor) => ({
      visitorId: visitor.id,
      belief: day === 1 ? `${visitor.shortName}还很警戒。` : `${visitor.shortName}记得昨天。`,
      hiddenNeed: visitor.caseSummary || visitor.story[0] || visitor.line,
      suggestedResponse: responseForFocus(visitor.focus),
      line: visitor.line
    })),
    nightOptions: [
      { id: "hear", text: "问问今天哪里难", targetResponse: "empathy" },
      { id: "fact", text: "整理事实小纸条", targetResponse: "fact" },
      { id: "plan", text: "约好明天步骤", targetResponse: "action" },
      { id: "gift", text: "送对口小礼物", targetResponse: "gift" }
    ],
    broadcastLines: dayEvents.length
      ? dayEvents.slice(-3).map((event) => `${event.shortName}说：${event.line}`)
      : [day === 1 ? "森林还在观望。" : "昨晚的回信在路上传开。"],
    eventLine: day === 4 ? "今晚会有人愿意介绍朋友。" : undefined,
    directorNote: day === 1 ? "先降低警戒，再追求高分。" : "夜晚选择会改写明天开场。"
  };
}
