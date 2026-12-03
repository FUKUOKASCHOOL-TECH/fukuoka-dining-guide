/**
 * 案内データの型定義。
 * スライド17「データの基本例」の category / scene / locale / content 構造に対応。
 * 将来は category に "transport" などを追加して他分野へ展開する想定。
 */

/** 利用者向けの表示言語（ja は原文管理用） */
export const LOCALES = ["ko", "zh-TW", "en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

/** 観光客が選べる言語（初期対象） */
export const VISITOR_LOCALES = ["ko", "zh-TW", "en"] as const satisfies readonly Locale[];

export const SCENES = ["before", "ordering", "during", "payment"] as const;
/** 入店前 / 注文時 / 食事中 / 会計時 */
export type Scene = (typeof SCENES)[number];

export const CATEGORIES = ["restaurant"] as const;
export type Category = (typeof CATEGORIES)[number];

export type LocalizedText = Record<Locale, string>;

export interface Source {
  label: string;
  url: string;
}

export interface FaqEntry {
  id: string;
  category: Category;
  scene: Scene;
  /** 店舗ごとに異なる内容。true のとき「店舗へ確認」を必ず表示する */
  storeSpecific: boolean;
  title: LocalizedText;
  body: LocalizedText;
  /**
   * 店員に見せる確認文。ja が店員に見せる日本語、他言語はその意味。
   */
  staffPhrase?: LocalizedText;
  /** AI（意図推定）に渡す英語の短い説明。本文の代わりに送ってトークンを抑える */
  aiHint: string;
  /** 簡易FAQ検索・モックAI用のキーワード */
  keywords: Partial<Record<Locale, string[]>>;
  /** content.sources のキー。空配列のときは「出典確認中」と表示 */
  sourceIds: string[];
  review: {
    /** draft = 試作用（内容・翻訳が未確認） */
    status: "draft" | "reviewed";
    updatedAt: string;
    note?: string;
  };
}

export interface FaqContent {
  version: number;
  updatedAt: string;
  sources: Record<string, Source>;
  faqs: FaqEntry[];
}

/** 利用者の言語に絞り込んだ FAQ（API レスポンス・画面表示用） */
export interface LocalizedFaq {
  id: string;
  scene: Scene;
  storeSpecific: boolean;
  title: string;
  body: string;
  staffPhrase?: { ja: string; meaning: string };
  sources: Source[];
  reviewStatus: FaqEntry["review"]["status"];
  updatedAt: string;
}

/* ---------- API 契約 ---------- */

export const MAX_QUESTION_LENGTH = 200;

export interface AskRequest {
  locale: Locale;
  question: string;
}

export type AskResponse =
  | { status: "matched"; faqs: LocalizedFaq[] }
  /** 登録FAQに該当なし・対象外 → 定型案内 */
  | { status: "no_match" }
  /** 異常時などに AI 機能を停止中 */
  | { status: "disabled" }
  | { status: "invalid"; reason: string };

export const EVENT_TYPES = ["visit", "guide_view", "faq_view", "search"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface EventRequest {
  type: EventType;
  locale: Locale;
  /** QR の識別子（例: store-a）。直接アクセスは "direct" */
  src?: string;
  faqId?: string;
  scene?: Scene;
  /** search のときのヒット件数（検索語そのものは送らない） */
  resultCount?: number;
}

export const SRC_PATTERN = /^[a-z0-9-]{1,32}$/;
