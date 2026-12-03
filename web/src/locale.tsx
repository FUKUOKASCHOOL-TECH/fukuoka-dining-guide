import { isLocale, type Locale } from "@fdg/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { htmlLang } from "./i18n";
import { safeStorage } from "./storage";

const KEY = "fdg.locale";

interface LocaleState {
  /** 未選択なら null（言語選択画面を出す） */
  locale: Locale | null;
  setLocale: (l: Locale) => void;
}

const LocaleContext = createContext<LocaleState | null>(null);

/** URL の ?lang= → 保存値 の順に初期値を決める */
function initialLocale(): Locale | null {
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (isLocale(fromUrl)) return fromUrl;
  const saved = safeStorage.get("local", KEY);
  return isLocale(saved) ? saved : null;
}

/** 言語選択画面で目立たせる候補（端末の言語設定から推定） */
export function suggestedLocale(): Locale {
  const lang = (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase();
  if (lang.startsWith("ko")) return "ko";
  if (lang.startsWith("zh")) return "zh-TW";
  if (lang.startsWith("ja")) return "ja";
  return "en";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale | null>(initialLocale);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    safeStorage.set("local", KEY, l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = htmlLang[locale ?? "en"];
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleState(): LocaleState {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("LocaleProvider がありません");
  return ctx;
}

/** 言語選択済みの画面で使う */
export function useLocale(): Locale {
  return useLocaleState().locale ?? "en";
}
