import { ArrowRight, Gift, Moon, Send, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { eventsForLevel, giftsForLevel, socialRelationships } from "../data/socialData";
import { spriteAssets } from "../data/spriteAssets";
import { generatePhoneFollowUpOptions, generatePhoneReply, generateWeekEventScene } from "../services/aiService";
import type {
  FollowUpOption,
  LevelContent,
  PhoneMessage,
  PhoneReplyRequest,
  SocialGift,
  VisitorType,
  WeekEventRequest,
  WeekEventScene,
  WeekNpcSocialState,
  WeekProcessState
} from "../types";

type Props = {
  level: LevelContent;
  week: WeekProcessState;
  onContinue: () => void;
  onFinish: () => void;
  onSocialChange: (visitorId: string, delta: { trustDelta: number; biasDelta: number; clue?: string; giftId?: string }) => void;
  onEventResolved: (scene: WeekEventScene) => void;
};

export function WeekNightScreen({ level, week, onContinue, onFinish, onSocialChange, onEventResolved }: Props) {
  const daySummary = week.daySummaries.find((item) => item.day === week.day) || week.daySummaries[week.daySummaries.length - 1];
  const metIds = useMemo(() => uniqueIds(daySummary?.served.map((item) => item.visitorId).filter(Boolean) as string[]), [daySummary]);
  const contacts = metIds.map((id) => level.visitors.find((visitor) => visitor.id === id)).filter(Boolean) as VisitorType[];
  const fallbackContact = contacts[0] || level.visitors[0];
  const [visitorId, setVisitorId] = useState(fallbackContact?.id || "");
  const activeContact = contacts.find((visitor) => visitor.id === visitorId) || fallbackContact;
  const [messages, setMessages] = useState<PhoneMessage[]>([]);
  const [options, setOptions] = useState<FollowUpOption[]>([]);
  const [selectedGiftId, setSelectedGiftId] = useState("");
  const [thinking, setThinking] = useState(false);
  const [eventLoading, setEventLoading] = useState(false);
  const gifts = giftsForLevel(level.id);
  const selectedGift = gifts.find((gift) => gift.id === selectedGiftId);
  const event = eventsForLevel(level.id)[0];
  const isEventNight = week.day === 4 && Boolean(event);
  const isFinalNight = week.day >= week.maxDays;
  const eventScene = week.eventScene;

  useEffect(() => {
    setVisitorId(fallbackContact?.id || "");
  }, [fallbackContact?.id, week.day]);

  useEffect(() => {
    if (!activeContact) {
      setMessages([]);
      setOptions([]);
      return;
    }
    const intro = nightOpeningLine(level, week.day, activeContact, socialFor(week, activeContact.id));
    setMessages([{ id: `night-${week.day}-open`, sender: "system", text: intro }]);
    void refreshOptions(activeContact, [intro]);
  }, [activeContact?.id, week.day, level.id]);

  useEffect(() => {
    if (!isEventNight || !event || week.eventScene || eventLoading) return;
    setEventLoading(true);
    const request = buildEventRequest(level, week, event);
    generateWeekEventScene(request).then((scene) => {
      onEventResolved(scene);
      setEventLoading(false);
    }).catch(() => setEventLoading(false));
  }, [isEventNight, event?.id, week.eventScene?.title]);

  async function refreshOptions(contact: VisitorType, history: string[]) {
    setThinking(true);
    const nextOptions = await generatePhoneFollowUpOptions(buildPhoneRequest(contact, history));
    setOptions(nextOptions);
    setThinking(false);
  }

  async function sendOption(option: FollowUpOption) {
    if (!activeContact || thinking) return;
    const ownerMessage: PhoneMessage = { id: `owner-${Date.now()}`, sender: "owner", text: option.text };
    const waitMessage: PhoneMessage = { id: `wait-${Date.now()}`, sender: "system", text: `${activeContact.shortName}正在回想今天的事...` };
    const pending = [...messages, ownerMessage, waitMessage];
    setMessages(pending);
    setThinking(true);
    const reply = await generatePhoneReply(buildPhoneRequest(activeContact, pending.map((item) => item.text), { selectedText: option.text }));
    applyReply(activeContact, pending, reply.reply, reply.trustDelta, reply.biasDelta, reply.clue);
  }

  async function sendGift(gift: SocialGift) {
    if (!activeContact || thinking) return;
    const ownerMessage: PhoneMessage = { id: `gift-${Date.now()}`, sender: "owner", text: `送出：${gift.name}` };
    const waitMessage: PhoneMessage = { id: `wait-${Date.now()}`, sender: "system", text: `${activeContact.shortName}正在拆礼物...` };
    const pending = [...messages, ownerMessage, waitMessage];
    setMessages(pending);
    setThinking(true);
    const reply = await generatePhoneReply(
      buildPhoneRequest(activeContact, pending.map((item) => item.text), {
        selectedText: `送你${gift.name}`,
        giftName: gift.name,
        giftTags: gift.tags
      })
    );
    const giftMatched = gift.tags.some((tag) => [activeContact.focus, "comfort", "evidence", "sweet", "party", "herb", "sleep"].includes(tag));
    applyReply(activeContact, pending, reply.reply, reply.trustDelta + (giftMatched ? 2 : 0), reply.biasDelta, reply.clue, gift.id);
  }

  function applyReply(contact: VisitorType, pending: PhoneMessage[], reply: string, trustDelta: number, biasDelta: number, clue?: string, giftId?: string) {
    const filtered = pending.filter((message) => !message.id.startsWith("wait-"));
    const nextMessages = [
      ...filtered,
      { id: `npc-${Date.now()}`, sender: "npc" as const, text: reply },
      ...(clue ? [{ id: `clue-${Date.now()}`, sender: "system" as const, text: `新线索：${clue}` }] : [])
    ];
    setMessages(nextMessages);
    onSocialChange(contact.id, { trustDelta, biasDelta, clue, giftId });
    setThinking(false);
    void refreshOptions(contact, nextMessages.map((message) => message.text));
  }

  function buildPhoneRequest(contact: VisitorType, history: string[], extra: Partial<PhoneReplyRequest> = {}): PhoneReplyRequest {
    return {
      levelId: level.id,
      owner: level.protagonist.key,
      protagonistName: level.protagonist.name,
      jobName: level.protagonist.jobTitle,
      visitorId: contact.id,
      visitorName: contact.name,
      visitorShortName: contact.shortName,
      visitorFact: contact.fact,
      visitorLine: contact.line,
      visitorSecret: contact.secret || contact.story.at(-1),
      caseSummary: contact.caseSummary || contact.story[0],
      focus: contact.focus,
      relationshipHints: relationNames(contact, level),
      eventTitle: isEventNight ? event?.title : undefined,
      eventClue: isEventNight ? event?.clue : undefined,
      history: [`第${week.day}天夜晚`, ...history],
      ...extra
    };
  }

  return (
    <main className={`week-night-screen level-theme-${level.protagonist.key} level-id-${level.id}`}>
      <header className="week-night-header">
        <div>
          <p className="eyebrow">第 {week.day} 天夜晚</p>
          <h1>{isEventNight ? event?.title : "森林手机时间"}</h1>
          <p>{nightCopy(level, week.day, isEventNight, isFinalNight)}</p>
        </div>
        <div className="week-mini-calendar">
          {Array.from({ length: week.maxDays }, (_, index) => index + 1).map((day) => (
            <span className={`${day < week.day ? "done" : ""} ${day === week.day ? "active" : ""}`} key={day}>
              {day}
            </span>
          ))}
        </div>
      </header>

      <section className="week-night-layout">
        <aside className="week-day-card">
          <Moon size={22} />
          <b>今天的试岗</b>
          <strong>{daySummary?.averageScore || 0}分</strong>
          <p>{daySummary?.served.length || 0} 位小动物来过。晚上只会出现今天认识的人。</p>
          <div className="week-served-list">
            {contacts.map((contact) => {
              const social = socialFor(week, contact.id);
              return (
                <button className={contact.id === activeContact?.id ? "active" : ""} key={contact.id} onClick={() => setVisitorId(contact.id)} type="button">
                  <img alt="" src={spriteAssets.visitors[contact.className as keyof typeof spriteAssets.visitors]} />
                  <span>
                    <b>{contact.shortName}</b>
                    <small>信任 {social.trust} · 偏见 {Math.max(0, contact.initialBias + social.biasShift)}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="week-phone-card">
          <div className="week-phone-top">
            <img alt="" src={level.protagonist.workSprite} />
            <span>
              <b>{level.protagonist.shortName}的手机</b>
              <small>回信会影响明天的偏见和信任</small>
            </span>
          </div>
          <div className="week-phone-chat">
            {activeContact ? messages.map((message) => (
              <article className={`week-phone-message ${message.sender}`} key={message.id}>
                {message.sender === "npc" ? <img alt="" src={spriteAssets.visitors[activeContact.className as keyof typeof spriteAssets.visitors]} /> : null}
                <p>{message.text}</p>
              </article>
            )) : <p>今天还没有可联系的小动物。</p>}
          </div>
          <div className="week-phone-options">
            {options.map((option) => (
              <button disabled={thinking || !activeContact} key={option.id} onClick={() => sendOption(option)} type="button">
                <Send size={13} />
                {option.text}
              </button>
            ))}
            {thinking ? <em>森林信使正在写回信...</em> : null}
          </div>
        </section>

        <aside className="week-social-card">
          <div className="week-gift-shelf">
            <b><Gift size={16} /> 今晚礼物</b>
            <div className="week-gift-grid">
              {gifts.map((gift) => (
                <button className={selectedGiftId === gift.id ? "active" : ""} disabled={thinking || !activeContact} key={gift.id} onClick={() => setSelectedGiftId(gift.id)} type="button">
                  <img alt="" src={gift.sprite} />
                  <span>{gift.name}</span>
                </button>
              ))}
            </div>
            <p>{selectedGift?.description || "选礼物前，先看对方今天说过什么。"}</p>
            <button className="primary-button" disabled={!selectedGift || thinking || !activeContact} onClick={() => selectedGift && sendGift(selectedGift)} type="button">
              送出礼物
            </button>
          </div>

          {isEventNight ? (
            <article className="week-event-card">
              <b><Sparkles size={17} /> {eventScene?.title || event?.title}</b>
              <p>{eventScene?.setup || event?.description}</p>
              {eventLoading ? <em>大家正在布置灯串...</em> : null}
              {eventScene ? (
                <div className="week-event-lines">
                  <strong>{eventScene.hostLine}</strong>
                  {eventScene.lines.map((line, index) => (
                    <span key={`${line.speakerId}-${index}`}>
                      <img alt="" src={spriteAssets.visitors[line.className as keyof typeof spriteAssets.visitors] || level.protagonist.workSprite} />
                      <small><b>{line.speaker}</b>{line.line}</small>
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          ) : null}

          <button className="primary-button week-next-button" onClick={isFinalNight ? onFinish : onContinue} type="button">
            <ArrowRight size={16} />
            {isFinalNight ? "进入最终投票" : `进入第 ${week.day + 1} 天`}
          </button>
        </aside>
      </section>
    </main>
  );
}

function buildEventRequest(level: LevelContent, week: WeekProcessState, event: ReturnType<typeof eventsForLevel>[number]): WeekEventRequest {
  const invitedIds = uniqueIds([event.hostId, ...event.invitedIds, ...Object.keys(week.social)]).slice(0, 7);
  const invited = invitedIds.map((id) => {
    const visitor = level.visitors.find((item) => item.id === id) || level.visitors[0];
    const social = socialFor(week, visitor.id);
    return {
      id: visitor.id,
      name: visitor.name,
      shortName: visitor.shortName,
      className: visitor.className,
      bias: Math.max(0, Math.min(100, visitor.initialBias + social.biasShift)),
      trust: social.trust,
      caseSummary: visitor.caseSummary || visitor.story[0],
      secret: visitor.secret
    };
  });
  const daySummary = week.daySummaries.find((item) => item.day === week.day);
  const host = level.visitors.find((item) => item.id === event.hostId) || invited[0];
  return {
    levelId: level.id,
    day: week.day,
    protagonistName: level.protagonist.name,
    jobName: level.protagonist.jobTitle,
    eventTitle: event.title,
    eventDescription: event.description,
    eventClue: event.clue,
    hostName: "shortName" in host ? host.shortName : event.title,
    hostId: event.hostId,
    invited,
    dayServed: daySummary?.served.map((served) => ({
      visitorId: served.visitorId,
      shortName: served.shortName,
      score: served.score,
      serviceLabel: served.serviceLabel
    })) || []
  };
}

function socialFor(week: WeekProcessState, visitorId: string): WeekNpcSocialState {
  return week.social[visitorId] || {
    visitorId,
    trust: 35,
    biasShift: 0,
    contactCount: 0,
    giftIds: [],
    clues: [],
    metDays: []
  };
}

function relationNames(contact: VisitorType, level: LevelContent) {
  return (socialRelationships[contact.id] || [])
    .map((id) => level.visitors.find((visitor) => visitor.id === id)?.shortName)
    .filter(Boolean) as string[];
}

function nightOpeningLine(level: LevelContent, day: number, contact: VisitorType, social: WeekNpcSocialState) {
  const place = level.id === "witch-pharmacy" ? "药房" : "事务所";
  if (day === 1) return `${contact.shortName}白天刚来过${place}，还带着一点警戒心。`;
  if (social.contactCount > 0) return `${contact.shortName}还记得昨晚的回信，态度松了一点。`;
  return `${contact.shortName}今天来过${place}，也许愿意多聊一句。`;
}

function nightCopy(level: LevelContent, day: number, eventNight: boolean, finalNight: boolean) {
  if (finalNight) return "五天试岗结束。今晚的关系会进入最终投票。";
  if (eventNight) return "今晚有小活动。之前的回信、礼物和表现，会影响谁愿意替主角说话。";
  if (day === 1) return "第一天大家还很防备。发一条合适的消息，明天他们会少一点警戒。";
  return level.id === "witch-pharmacy" ? "复诊前的消息，会改变明天患者走进药房时的心情。" : "下班后的消息，会改变明天客户走进热线时的第一反应。";
}

function uniqueIds(ids: string[]) {
  return [...new Set(ids.filter(Boolean))];
}
