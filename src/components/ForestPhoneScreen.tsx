import { ArrowLeft, Gift, MessageCircle, Send, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { eventsForLevel, giftsForLevel, socialRelationships } from "../data/socialData";
import { spriteAssets } from "../data/spriteAssets";
import { generatePhoneFollowUpOptions, generatePhoneReply } from "../services/aiService";
import type {
  FollowUpOption,
  LevelContent,
  PhoneMessage,
  PhoneOwnerKey,
  PhoneReplyRequest,
  SocialGift,
  VisitorType
} from "../types";

type Props = {
  levels: LevelContent[];
  unlockedIds: string[];
  initialLevelId?: string;
  initialVisitorId?: string;
  onBack: () => void;
};

export function ForestPhoneScreen({ levels, unlockedIds, initialLevelId, initialVisitorId, onBack }: Props) {
  const playableLevels = levels.filter((level) => level.visitors.some((visitor) => unlockedIds.includes(visitor.id)));
  const [levelId, setLevelId] = useState(initialLevelId || playableLevels[0]?.id || levels[0]?.id);
  const level = levels.find((item) => item.id === levelId) || levels[0];
  const contacts = level.visitors.filter((visitor) => unlockedIds.includes(visitor.id));
  const [visitorId, setVisitorId] = useState(initialVisitorId || contacts[0]?.id || "");
  const activeContact = contacts.find((visitor) => visitor.id === visitorId) || contacts[0];
  const [owner, setOwner] = useState<PhoneOwnerKey>(level.protagonist.key);
  const [messages, setMessages] = useState<PhoneMessage[]>([]);
  const [options, setOptions] = useState<FollowUpOption[]>([]);
  const [selectedGiftId, setSelectedGiftId] = useState("");
  const [thinking, setThinking] = useState(false);
  const [bond, setBond] = useState<Record<string, number>>({});
  const relationships = useMemo(() => relationNames(activeContact, level), [activeContact, level]);
  const levelGifts = giftsForLevel(level.id);
  const event = eventsForLevel(level.id).find((item) => unlockedIds.includes(item.hostId));
  const selectedGift = levelGifts.find((gift) => gift.id === selectedGiftId);

  useEffect(() => {
    setOwner(level.protagonist.key);
    const nextContact = level.visitors.find((visitor) => unlockedIds.includes(visitor.id) && visitor.id === initialVisitorId) || contacts[0];
    setVisitorId(nextContact?.id || "");
  }, [level.id]);

  useEffect(() => {
    if (!activeContact) {
      setMessages([]);
      setOptions([]);
      return;
    }
    const intro = openingMessage(level, activeContact);
    setMessages([{ id: "system-open", sender: "system", text: intro }]);
    void refreshOptions(activeContact, [intro]);
  }, [activeContact?.id, owner, level.id]);

  async function refreshOptions(contact: VisitorType, history: string[]) {
    setThinking(true);
    const request = buildRequest(contact, history);
    const nextOptions = await generatePhoneFollowUpOptions(request);
    setOptions(nextOptions);
    setThinking(false);
  }

  async function sendOption(option: FollowUpOption) {
    if (!activeContact || thinking) return;
    const ownerMessage: PhoneMessage = { id: `owner-${Date.now()}`, sender: "owner", text: option.text };
    const waitMessage: PhoneMessage = { id: `wait-${Date.now()}`, sender: "system", text: `森林信使正在等${activeContact.shortName}回信...` };
    const nextMessages: PhoneMessage[] = [...messages, ownerMessage, waitMessage];
    setMessages(nextMessages);
    setThinking(true);
    const reply = await generatePhoneReply(buildRequest(activeContact, nextMessages.map((item) => item.text), { selectedText: option.text }));
    applyReply(activeContact, nextMessages, reply.reply, reply.trustDelta, reply.biasDelta, reply.clue);
  }

  async function sendGift(giftItem: SocialGift) {
    if (!activeContact || thinking) return;
    const ownerMessage: PhoneMessage = { id: `gift-${Date.now()}`, sender: "owner", text: `送出：${giftItem.name}` };
    const waitMessage: PhoneMessage = { id: `wait-${Date.now()}`, sender: "system", text: `森林信使正在看${activeContact.shortName}拆礼物...` };
    const nextMessages: PhoneMessage[] = [...messages, ownerMessage, waitMessage];
    setMessages(nextMessages);
    setThinking(true);
    const reply = await generatePhoneReply(
      buildRequest(activeContact, nextMessages.map((item) => item.text), {
        giftName: giftItem.name,
        giftTags: giftItem.tags,
        selectedText: `送给你${giftItem.name}`
      })
    );
    applyReply(activeContact, nextMessages, reply.reply, reply.trustDelta + giftBonus(giftItem), reply.biasDelta, reply.clue || giftClue(giftItem, event));
  }

  function applyReply(contact: VisitorType, pendingMessages: PhoneMessage[], reply: string, trustDelta: number, biasDelta: number, clue?: string) {
    const filtered = pendingMessages.filter((message) => !message.id.startsWith("wait-"));
    const safeReply = avoidRepeatedReply(reply, filtered);
    const npcReply: PhoneMessage = { id: `npc-${Date.now()}`, sender: "npc", text: safeReply };
    const clueMessage: PhoneMessage | undefined = clue && !hasClue(filtered, clue) ? { id: `clue-${Date.now()}`, sender: "system", text: `线索：${clue}` } : undefined;
    const nextMessages = clueMessage ? [...filtered, npcReply, clueMessage] : [...filtered, npcReply];
    setMessages(nextMessages);
    setBond((current) => ({ ...current, [contact.id]: Math.max(0, Math.min(100, (current[contact.id] || 38) + trustDelta - biasDelta)) }));
    setThinking(false);
    void refreshOptions(contact, nextMessages.map((message) => message.text));
  }

  function buildRequest(contact: VisitorType, history: string[], extra: Partial<PhoneReplyRequest> = {}): PhoneReplyRequest {
    return {
      levelId: level.id,
      owner,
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
      relationshipHints: relationships,
      eventTitle: event?.title,
      eventClue: event?.clue,
      history,
      ...extra
    };
  }

  return (
    <main className="phone-screen">
      <header className="phone-header">
        <div>
          <p className="eyebrow">森林手机</p>
          <h1>继续把话说完</h1>
          <p>第一次接待只是认识。后续消息、礼物和小事件，会慢慢改变大家对主角的看法。</p>
        </div>
        <button className="secondary-button" onClick={onBack} type="button">
          <ArrowLeft size={17} />
          回到档案
        </button>
      </header>

      <section className="phone-layout">
        <aside className="phone-contact-panel">
          <div className="phone-owner-switch">
            {levels.map((item) => (
              <button
                className={item.id === level.id ? "active" : ""}
                disabled={!item.visitors.some((visitor) => unlockedIds.includes(visitor.id))}
                key={item.id}
                onClick={() => setLevelId(item.id)}
                type="button"
              >
                {item.protagonist.shortName}的手机
              </button>
            ))}
          </div>

          <div className="phone-contact-list">
            {contacts.length ? contacts.map((contact) => (
              <button className={contact.id === activeContact?.id ? "active" : ""} key={contact.id} onClick={() => setVisitorId(contact.id)} type="button">
                <img alt="" src={spriteAssets.visitors[contact.className as keyof typeof spriteAssets.visitors]} />
                <span>
                  <b>{contact.shortName}</b>
                  <small>{contact.caseSummary || contact.line}</small>
                </span>
              </button>
            )) : (
              <article className="phone-empty-card">
                <b>还没有联系人</b>
                <span>先在关卡里把客户接待到最后。</span>
              </article>
            )}
          </div>
        </aside>

        <section className={`forest-phone-device owner-${owner}`}>
          <div className="phone-topbar">
            <img alt="" src={owner === "witch" ? spriteAssets.witch.pharmacist : spriteAssets.wolf.suitNavy} />
            <span>
              <b>{level.protagonist.shortName}</b>
              <small>{level.protagonist.jobTitle}</small>
            </span>
          </div>

          <div className="phone-chat-window">
            {activeContact ? messages.map((message) => (
              <article className={`phone-message ${message.sender}`} key={message.id}>
                {message.sender === "npc" ? <img alt="" src={spriteAssets.visitors[activeContact.className as keyof typeof spriteAssets.visitors]} /> : null}
                <p>{message.text}</p>
              </article>
            )) : (
              <article className="phone-message system"><p>选择一个已解锁联系人。</p></article>
            )}
          </div>

          <div className="phone-options">
            {options.map((option) => (
              <button disabled={!activeContact || thinking} key={option.id} onClick={() => sendOption(option)} type="button">
                <Send size={14} />
                {option.text}
              </button>
            ))}
            {thinking ? <span className="phone-thinking">森林信使正在写新回信...</span> : null}
          </div>
        </section>

        <aside className="phone-side-panel">
          <article className="relationship-card">
            <div>
              <MessageCircle size={17} />
              <b>{activeContact ? `${activeContact.shortName}的关系线` : "关系线"}</b>
            </div>
            <p>{relationships.length ? `可能认识：${relationships.join("、")}` : "继续聊天，才会听见他和别人的关系。"}</p>
            <div className="bond-meter">
              <span style={{ width: `${activeContact ? bond[activeContact.id] || 38 : 0}%` }} />
            </div>
            <small>信任 {activeContact ? bond[activeContact.id] || 38 : 0}</small>
          </article>

          {event ? (
            <article className="special-event-card">
              <Sparkles size={18} />
              <b>{event.title}</b>
              <p>{event.description}</p>
              <small>线索：{event.clue}</small>
            </article>
          ) : null}

          <article className="gift-shelf">
            <div>
              <Gift size={17} />
              <b>送礼物</b>
            </div>
            <div className="gift-grid">
              {levelGifts.map((giftItem) => (
                <button
                  className={giftItem.id === selectedGiftId ? "active" : ""}
                  disabled={!activeContact || thinking}
                  key={giftItem.id}
                  onClick={() => setSelectedGiftId(giftItem.id)}
                  type="button"
                >
                  <img alt="" src={giftItem.sprite} />
                  <span>{giftItem.name}</span>
                </button>
              ))}
            </div>
            <p>{selectedGift ? selectedGift.description : "先选一个礼物，再看对方的反应。"}</p>
            <button className="primary-button gift-send-button" disabled={!selectedGift || !activeContact || thinking} onClick={() => selectedGift && sendGift(selectedGift)} type="button">
              送出礼物
            </button>
          </article>
        </aside>
      </section>
    </main>
  );
}

function openingMessage(level: LevelContent, contact: VisitorType) {
  if (level.id === "witch-pharmacy") {
    return `${contact.shortName}已经来过药房：${contact.caseSummary || contact.line}`;
  }
  return `${contact.shortName}已经来过事务所：${contact.caseSummary || contact.line}`;
}

function relationNames(contact: VisitorType | undefined, level: LevelContent) {
  if (!contact) return [];
  return (socialRelationships[contact.id] || [])
    .map((id) => level.visitors.find((visitor) => visitor.id === id)?.shortName)
    .filter(Boolean) as string[];
}

function giftBonus(giftItem: SocialGift) {
  if (giftItem.tags.includes("birthday") || giftItem.tags.includes("medicine")) return 2;
  return 0;
}

function giftClue(giftItem: SocialGift, event?: { preferredGiftTags: string[]; clue: string }) {
  if (!event) return undefined;
  return giftItem.tags.some((tag) => event.preferredGiftTags.includes(tag)) ? event.clue : undefined;
}

function hasClue(messages: PhoneMessage[], clue: string) {
  return messages.some((message) => message.text.includes(clue));
}

function avoidRepeatedReply(reply: string, messages: PhoneMessage[]) {
  const normalized = reply.replace(/[，。！？,.!?]/g, "");
  const repeated = messages.some((message) => message.sender === "npc" && message.text.replace(/[，。！？,.!?]/g, "") === normalized);
  if (!repeated) return reply;
  return "我刚刚那句不够清楚，我换个说法：我愿意再多说一点。";
}
