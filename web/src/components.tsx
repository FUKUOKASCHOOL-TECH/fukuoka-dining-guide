import type { LocalizedFaq, Scene } from "@fdg/shared";
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  DoorOpen,
  Expand,
  Globe,
  MessageSquareText,
  Receipt,
  ShoppingBasket,
  Soup,
  Utensils,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatDate, localeNames, t } from "./i18n";
import { useLocale } from "./locale";

export function SceneIcon({ scene, size = 22 }: { scene: Scene; size?: number }) {
  const Icon = { before: DoorOpen, ordering: ShoppingBasket, during: Soup, payment: Receipt }[scene];
  return <Icon size={size} aria-hidden />;
}

export function Layout({ children, showBack = true }: { children: ReactNode; showBack?: boolean }) {
  const locale = useLocale();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="app">
      <header className="topbar">
        {showBack ? (
          <button className="icon-btn" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} aria-label={t("back", locale)}>
            <ChevronLeft size={22} />
          </button>
        ) : (
          <span className="icon-btn placeholder" aria-hidden />
        )}
        <Link to="/" className="brand" aria-label={t("home", locale)}>
          <span className="brand-mark"><Utensils size={16} aria-hidden /></span>
          <span className="brand-name">Fukuoka Dining Guide</span>
        </Link>
        <Link
          to={`/language?next=${encodeURIComponent(location.pathname)}`}
          className="lang-pill"
          aria-label={t("language", locale)}
        >
          <Globe size={15} aria-hidden />
          <span>{localeNames[locale]}</span>
        </Link>
      </header>
      <main className="content">{children}</main>
      <footer className="footer">
        <p>{t("footer", locale)}</p>
        <a href="https://www.japan.travel/en/responsible-travel-guide/japanese-customs-and-etiquette/" target="_blank" rel="noreferrer">
          {t("officialInfo", locale)}
        </a>
      </footer>
    </div>
  );
}

/** 店員に見せる日本語を全画面で表示 */
function StaffOverlay({ ja, meaning, onClose }: { ja: string; meaning: string; onClose: () => void }) {
  const locale = useLocale();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <button className="overlay-close" onClick={onClose}>
        <X size={20} aria-hidden /> {t("close", locale)}
      </button>
      <p className="overlay-ja" lang="ja">{ja}</p>
      <p className="overlay-meaning">{meaning}</p>
    </div>
  );
}

export function StaffPhrase({ ja, meaning }: { ja: string; meaning: string }) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <div className="staff">
      <div className="staff-head">
        <MessageSquareText size={16} aria-hidden />
        <span>{t("showStaff", locale)}</span>
      </div>
      <p className="staff-ja" lang="ja">{ja}</p>
      <p className="staff-meaning">
        <span className="muted">{t("meaning", locale)}：</span>
        {meaning}
      </p>
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        <Expand size={15} aria-hidden /> {t("showLarge", locale)}
      </button>
      {open && <StaffOverlay ja={ja} meaning={meaning} onClose={() => setOpen(false)} />}
    </div>
  );
}

export function FaqDetail({ faq }: { faq: LocalizedFaq }) {
  const locale = useLocale();
  return (
    <article className="faq">
      <h2 className="faq-title">{faq.title}</h2>
      <p className="faq-body">{faq.body}</p>

      {faq.storeSpecific && (
        <div className="notice" role="note">
          <AlertCircle size={18} aria-hidden />
          <span>{t("storeCheck", locale)}</span>
        </div>
      )}

      {faq.staffPhrase && <StaffPhrase ja={faq.staffPhrase.ja} meaning={faq.staffPhrase.meaning} />}

      <div className="meta">
        <div>
          <span className="meta-label">{t("sources", locale)}</span>
          {faq.sources.length === 0 ? (
            <span className="muted">{t("sourcePending", locale)}</span>
          ) : (
            <ul className="sources">
              {faq.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <span className="meta-label">{t("updated", locale)}</span>
          <span>{formatDate(faq.updatedAt, locale)}</span>
        </div>
        {faq.reviewStatus === "draft" && <span className="badge">{t("draft", locale)}</span>}
      </div>
    </article>
  );
}

export function FaqLink({ id, title, scene }: { id: string; title: string; scene: Scene }) {
  return (
    <Link to={`/faq/${id}`} className="faq-link">
      <span className={`dot dot-${scene}`}><SceneIcon scene={scene} size={16} /></span>
      <span>{title}</span>
      <ChevronLeft size={18} className="chev" aria-hidden />
    </Link>
  );
}

export const EntryIcons = { ask: MessageSquareText, search: BookOpen };
