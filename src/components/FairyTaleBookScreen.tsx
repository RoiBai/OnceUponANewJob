import { BookOpen, CheckCircle, Loader2, X } from "lucide-react";
import { useState } from "react";
import { spriteAssets } from "../data/spriteAssets";
import type { FairyTaleEpilogue, LevelContent, ResultSummary, ServedVisitor, VisitorType } from "../types";

type Props = {
  epilogue?: FairyTaleEpilogue | null;
  loading?: boolean;
  level: LevelContent;
  result: ResultSummary;
  onClose: () => void;
};

export function FairyTaleBookScreen({ epilogue, loading = false, level, result, onClose }: Props) {
  const [closing, setClosing] = useState(false);

  function closeBook() {
    setClosing(true);
    window.setTimeout(onClose, 720);
  }

  return (
    <main className={`storybook-screen level-theme-${level.protagonist.key} level-id-${level.id} ${closing ? "closing" : ""}`}>
      <section className="storybook-book">
        <aside className="storybook-spine">
          <BookOpen size={34} />
          <span>新童话</span>
        </aside>

        <div className="storybook-page storybook-cover-page">
          <p className="eyebrow">{level.chapter}后记</p>
          <h1>{epilogue?.title || "新故事正在写"}</h1>
          <h2>{epilogue?.subtitle || "请稍等，森林里的书页正在翻动。"}</h2>
          <div className="storybook-score">
            {[1, 2, 3].map((star) => (
              <span className={star <= result.stars ? "active" : ""} key={star}>★</span>
            ))}
          </div>
          <p className="storybook-headline">{epilogue?.headline || "从旧传闻到新事实"}</p>
        </div>

        <article className="storybook-page storybook-reading-page">
          {loading || !epilogue ? (
            <div className="storybook-loading">
              <Loader2 size={28} />
              <b>故事正在生成...</b>
              <p>这次会写成一篇完整的教育童话，不是几句短评。</p>
            </div>
          ) : (
            <>
              <div className="storybook-chapter-title">
                <span>教育童话</span>
                <h2>{epilogue.headline}</h2>
              </div>

              <div className="storybook-scroll">
                {epilogue.pages.map((page, index) => (
                  <section className="storybook-paragraph" key={`${index}-${page.slice(0, 8)}`}>
                    <StorySpriteScene bubble={epilogue.bubbles?.[index]} index={index} level={level} page={page} result={result} />
                    <p>{page}</p>
                  </section>
                ))}
                <div className="storybook-lesson">
                  <CheckCircle size={18} />
                  <b>{epilogue.lesson}</b>
                </div>
              </div>
            </>
          )}

          <button className="book-close-button" disabled={!epilogue} onClick={closeBook} type="button">
            <X size={18} />
            {epilogue?.closingLine || "等故事写完"}
          </button>
        </article>
      </section>
    </main>
  );
}

function StorySpriteScene({
  bubble,
  index,
  level,
  page,
  result
}: {
  bubble?: string;
  index: number;
  level: LevelContent;
  page: string;
  result: ResultSummary;
}) {
  const visitors = featuredVisitors(index, result, level);
  const protagonistSrc =
    index >= 3 && result.stars >= 3 ? level.protagonist.hiredSprite : level.protagonist.workSprite;
  const sceneBubble = bubble || extractBubble(page, level.protagonist.shortName, index);

  return (
    <figure className={`storybook-sprite-illustration scene-${index % 4}`}>
      <div className="storybook-sprite-stage">
        <span className="storybook-stage-sign">{defaultCaption(index, level)}</span>
        <div className="storybook-character protagonist">
          <span className="storybook-character-bubble">{sceneBubble}</span>
          <img alt="" src={protagonistSrc} />
        </div>
        {visitors.map((visitor, visitorIndex) => (
          <div className={`storybook-character npc npc-${visitorIndex}`} key={`${visitor.shortName}-${visitorIndex}`}>
            <span className="storybook-character-bubble">{lineForVisitor(page, visitor, visitorIndex)}</span>
            <img alt="" src={visitor.sprite} />
            <b>{visitor.shortName}</b>
          </div>
        ))}
      </div>
      <figcaption>{defaultCaption(index, level)}</figcaption>
    </figure>
  );
}

function featuredVisitors(index: number, result: ResultSummary, level: LevelContent) {
  const served = result.served.length ? result.served : fallbackServed(level);
  const rotated = served.slice(index % Math.max(1, served.length)).concat(served.slice(0, index % Math.max(1, served.length)));
  return rotated.slice(0, 2).map((servedVisitor, visitorIndex) => {
    const type = level.visitors.find((visitor) => visitor.id === servedVisitor.visitorId) || level.visitors[visitorIndex];
    return visitorSceneData(servedVisitor, type);
  });
}

function fallbackServed(level: LevelContent): ServedVisitor[] {
  return level.visitors.slice(0, 2).map((visitor) => ({
    id: visitor.id,
    visitorId: visitor.id,
    name: visitor.name,
    shortName: visitor.shortName,
    className: visitor.className,
    score: 60,
    trustDelta: 0,
    serviceLabel: "还在观察"
  }));
}

function visitorSceneData(servedVisitor: ServedVisitor, type?: VisitorType) {
  const className = servedVisitor.className || type?.className || "rabbit";
  const sprite = spriteAssets.visitors[className as keyof typeof spriteAssets.visitors] || spriteAssets.visitors.rabbit;
  return {
    shortName: servedVisitor.shortName || type?.shortName || servedVisitor.name,
    score: servedVisitor.score,
    serviceLabel: servedVisitor.serviceLabel,
    sprite
  };
}

function lineForVisitor(page: string, visitor: ReturnType<typeof visitorSceneData>, index: number) {
  const sentence = page
    .split(/[。！？]/)
    .map((item) => item.trim())
    .find((item) => item.includes(visitor.shortName));
  if (sentence) return trimBubble(sentence.replace(visitor.shortName, "").replace(/^[:：，、]/, ""));
  if (visitor.score >= 78) return index === 0 ? "我愿意再听。" : "这次有事实。";
  if (visitor.score < 50) return index === 0 ? "我还不放心。" : "下次再试。";
  return index === 0 ? "我想想看。" : "可以再观察。";
}

function extractBubble(page: string, protagonistName: string, index: number) {
  const sentence = page
    .split(/[。！？]/)
    .map((item) => item.trim())
    .find((item) => item.includes(protagonistName));
  if (sentence) return trimBubble(sentence.replace(protagonistName, "").replace(/^[:：，、]/, ""));
  if (index === 0) return "先看今天的事。";
  if (index === 1) return "我会慢慢来。";
  if (index === 2) return "事实写清楚。";
  return "故事还会改。";
}

function trimBubble(text: string) {
  const cleaned = text.replace(/[“”"《》]/g, "").trim();
  return cleaned.length > 18 ? `${cleaned.slice(0, 17)}…` : cleaned || "我听见了。";
}

function defaultCaption(index: number, level: LevelContent) {
  if (level.id === "witch-pharmacy") {
    if (index === 0) return "旧传闻来到药房";
    if (index === 1) return "问诊台亮起";
    if (index === 2) return "药方被重新读";
    return "药草书合上";
  }
  if (index === 0) return "旧故事先到一步";
  if (index === 1) return "服务柜台亮起";
  if (index === 2) return "公告被重新读";
  return "森林重新读这一页";
}
