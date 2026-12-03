import {
  bundledContent,
  faqsByScene,
  findFaq,
  isScene,
  localizeFaq,
  MAX_QUESTION_LENGTH,
  searchFaqs,
  SCENES,
  VISITOR_LOCALES,
  type AskResponse,
  type Locale,
} from "@fdg/shared";
import { Search, Send, Sparkles, Utensils } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ask, track } from "./api";
import { EntryIcons, FaqDetail, FaqLink, Layout, SceneIcon } from "./components";
import { askExamples, localeNames, sceneLabels, t } from "./i18n";
import { suggestedLocale, useLocale, useLocaleState } from "./locale";

const content = bundledContent;

/* ---------- 言語選択（STEP 2） ---------- */
export function LanguagePage() {
  const { locale, setLocale } = useLocaleState();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const suggested = locale ?? suggestedLocale();
  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const choose = (l: Locale) => {
    setLocale(l);
    navigate(safeNext, { replace: true });
  };

  return (
    <div className="lang-screen">
      <div className="lang-hero">
        <span className="brand-mark large"><Utensils size={26} aria-hidden /></span>
        <h1>Fukuoka Dining Guide</h1>
        <p className="lang-sub">
          {VISITOR_LOCALES.map((l) => (
            <span key={l} lang={l}>{t("chooseLanguage", l)}</span>
          ))}
        </p>
      </div>
      <div className="lang-list">
        {VISITOR_LOCALES.map((l) => (
          <button key={l} className={`lang-btn ${l === suggested ? "is-suggested" : ""}`} onClick={() => choose(l)} lang={l}>
            <span className="lang-name">{localeNames[l]}</span>
            <span className="lang-tag">{t("tagline", l)}</span>
          </button>
        ))}
        <button className="lang-btn lang-btn-ja" onClick={() => choose("ja")} lang="ja">
          日本語（原文）
        </button>
      </div>
    </div>
  );
}

/** 言語未選択なら言語選択へ */
export function RequireLocale({ children }: { children: JSX.Element }) {
  const { locale } = useLocaleState();
  if (!locale) {
    const next = window.location.pathname + window.location.search;
    return <Navigate to={`/language?next=${encodeURIComponent(next)}`} replace />;
  }
  return children;
}

/* ---------- ホーム ---------- */
export function HomePage() {
  const locale = useLocale();
  return (
    <Layout showBack={false}>
      <section className="hero">
        <p className="hero-tagline">{t("tagline", locale)}</p>
        <p className="hero-lead">{t("homeLead", locale)}</p>
      </section>

      <section className="entry-row">
        <Link to="/ask" className="entry entry-ai">
          <EntryIcons.ask size={22} aria-hidden />
          <span className="entry-title">{t("askAi", locale)}</span>
          <span className="entry-desc">{t("askAiDesc", locale)}</span>
        </Link>
        <Link to="/search" className="entry">
          <Search size={22} aria-hidden />
          <span className="entry-title">{t("search", locale)}</span>
          <span className="entry-desc">{t("searchDesc", locale)}</span>
        </Link>
      </section>

      <h2 className="section-title">{t("guideHeading", locale)}</h2>
      <ol className="scene-list">
        {SCENES.map((scene, i) => (
          <li key={scene}>
            <Link to={`/guide/${scene}`} className={`scene-card scene-${scene}`}>
              <span className="scene-step">{i + 1}</span>
              <span className="scene-icon"><SceneIcon scene={scene} size={24} /></span>
              <span className="scene-text">
                <span className="scene-name">{sceneLabels[scene].name[locale]}</span>
                <span className="scene-desc">{sceneLabels[scene].desc[locale]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Layout>
  );
}

/* ---------- 場面別ガイド ---------- */
export function ScenePage() {
  const locale = useLocale();
  const { scene } = useParams();
  useEffect(() => {
    if (isScene(scene)) track({ type: "guide_view", locale, scene });
  }, [scene, locale]);

  if (!isScene(scene)) return <NotFoundPage />;
  const faqs = faqsByScene(content, scene);
  return (
    <Layout>
      <div className={`scene-header scene-${scene}`}>
        <span className="scene-icon"><SceneIcon scene={scene} size={26} /></span>
        <div>
          <h1>{sceneLabels[scene].name[locale]}</h1>
          <p>{sceneLabels[scene].desc[locale]}</p>
        </div>
      </div>
      <div className="faq-list">
        {faqs.map((f) => (
          <FaqLink key={f.id} id={f.id} title={f.title[locale]} scene={f.scene} />
        ))}
      </div>
    </Layout>
  );
}

/* ---------- FAQ 詳細 ---------- */
export function FaqPage() {
  const locale = useLocale();
  const { id } = useParams();
  const faq = id ? findFaq(content, id) : undefined;
  useEffect(() => {
    if (faq) track({ type: "faq_view", locale, faqId: faq.id });
  }, [faq, locale]);

  if (!faq) return <NotFoundPage />;
  const others = faqsByScene(content, faq.scene).filter((f) => f.id !== faq.id);
  return (
    <Layout>
      <Link to={`/guide/${faq.scene}`} className={`crumb scene-${faq.scene}`}>
        <SceneIcon scene={faq.scene} size={15} /> {sceneLabels[faq.scene].name[locale]}
      </Link>
      <FaqDetail faq={localizeFaq(content, faq, locale)} />
      <h3 className="section-title small">{t("moreInScene", locale)}</h3>
      <div className="faq-list">
        {others.map((f) => (
          <FaqLink key={f.id} id={f.id} title={f.title[locale]} scene={f.scene} />
        ))}
      </div>
    </Layout>
  );
}

/* ---------- AI チャット ---------- */
type Turn = { question: string; result: AskResponse | { status: "network_error" } | null };

export function AskPage() {
  const locale = useLocale();
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  const submit = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setQuestion("");
    setTurns((prev) => [...prev, { question: trimmed, result: null }]);
    let result: Turn["result"];
    try {
      result = await ask(locale, trimmed);
    } catch {
      result = { status: "network_error" };
    }
    setTurns((prev) => prev.map((turn, i) => (i === prev.length - 1 ? { ...turn, result } : turn)));
    setBusy(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(question);
  };

  return (
    <Layout>
      <h1 className="page-title"><Sparkles size={20} aria-hidden /> {t("askAi", locale)}</h1>
      <p className="muted small">{t("aiNotice", locale)}</p>

      {turns.length === 0 && (
        <div className="examples">
          <span className="meta-label">{t("examples", locale)}</span>
          {askExamples[locale].map((ex) => (
            <button key={ex} className="chip" onClick={() => void submit(ex)}>{ex}</button>
          ))}
        </div>
      )}

      <div className="chat">
        {turns.map((turn, i) => (
          <div key={i} className="turn">
            <div className="bubble-user">{turn.question}</div>
            {turn.result === null ? (
              <div className="bubble-bot loading">{t("asking", locale)}</div>
            ) : turn.result.status === "matched" ? (
              turn.result.faqs.map((faq) => (
                <div key={faq.id} className="bubble-bot">
                  <FaqDetail faq={faq} />
                  <Link className="small" to={`/guide/${faq.scene}`}>
                    {sceneLabels[faq.scene].name[locale]} →
                  </Link>
                </div>
              ))
            ) : (
              <div className="bubble-bot fixed">
                {turn.result.status === "no_match" && (
                  <>
                    <p>{t("noMatch", locale)}</p>
                    <Link to="/">{t("guideHeading", locale)} →</Link>
                  </>
                )}
                {turn.result.status === "disabled" && <p>{t("disabled", locale)}</p>}
                {turn.result.status === "invalid" && <p>{t("invalid", locale)}</p>}
                {turn.result.status === "network_error" && <p>{t("networkError", locale)}</p>}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} className="chat-end" />
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t("askPlaceholder", locale)}
          maxLength={MAX_QUESTION_LENGTH}
          rows={2}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit(question);
            }
          }}
          aria-label={t("askAi", locale)}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !question.trim()} aria-label={t("send", locale)}>
          <Send size={18} aria-hidden />
        </button>
      </form>
      <p className="muted tiny composer-note">
        {t("aiPrivacy", locale)} {question.length}/{MAX_QUESTION_LENGTH}
      </p>
    </Layout>
  );
}

/* ---------- 簡易FAQ検索（比較用） ---------- */
export function SearchPage() {
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchFaqs(content, locale, query), [locale, query]);

  // 検索語は送らず、ヒット件数だけを記録する
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => track({ type: "search", locale, resultCount: results.length }), 1200);
    return () => clearTimeout(timer);
  }, [query, results.length, locale]);

  return (
    <Layout>
      <h1 className="page-title"><Search size={20} aria-hidden /> {t("search", locale)}</h1>
      <div className="searchbox">
        <Search size={18} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder", locale)}
          aria-label={t("search", locale)}
          autoFocus
        />
      </div>
      {query.trim() && (
        <p className="muted small">
          {results.length} {t("results", locale)}
        </p>
      )}
      {query.trim() && results.length === 0 ? (
        <div className="empty">
          <p>{t("noResults", locale)}</p>
          <Link to="/ask" className="btn btn-ghost">{t("askAi", locale)} →</Link>
        </div>
      ) : (
        <div className="faq-list">
          {results.map((f) => (
            <FaqLink key={f.id} id={f.id} title={f.title[locale]} scene={f.scene} />
          ))}
        </div>
      )}
    </Layout>
  );
}

export function NotFoundPage() {
  const locale = useLocale();
  return (
    <Layout>
      <div className="empty">
        <p>{t("notFound", locale)}</p>
        <Link to="/" className="btn btn-ghost">{t("home", locale)}</Link>
      </div>
    </Layout>
  );
}
