import rawContent from "../content/faq.json";
import {
  CATEGORIES,
  LOCALES,
  SCENES,
  type FaqContent,
  type FaqEntry,
  type Locale,
  type LocalizedFaq,
  type Scene,
} from "./types";

/** リポジトリに同梱した原稿（ビルド時に取り込む） */
export const bundledContent = rawContent as FaqContent;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function isScene(value: unknown): value is Scene {
  return typeof value === "string" && (SCENES as readonly string[]).includes(value);
}

export function faqsByScene(content: FaqContent, scene: Scene): FaqEntry[] {
  return content.faqs.filter((f) => f.scene === scene);
}

export function findFaq(content: FaqContent, id: string): FaqEntry | undefined {
  return content.faqs.find((f) => f.id === id);
}

/** 1言語分に絞り込む。出典IDは実体に展開する */
export function localizeFaq(content: FaqContent, faq: FaqEntry, locale: Locale): LocalizedFaq {
  return {
    id: faq.id,
    scene: faq.scene,
    storeSpecific: faq.storeSpecific,
    title: faq.title[locale],
    body: faq.body[locale],
    staffPhrase: faq.staffPhrase
      ? { ja: faq.staffPhrase.ja, meaning: faq.staffPhrase[locale] }
      : undefined,
    sources: faq.sourceIds
      .map((id) => content.sources[id])
      .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    reviewStatus: faq.review.status,
    updatedAt: faq.review.updatedAt,
  };
}

/**
 * 原稿の整合性チェック。公開前・CI・Lambda 起動時に使う。
 * 問題があればメッセージの配列を返す（空なら OK）。
 */
export function validateContent(content: unknown): string[] {
  const errors: string[] = [];
  const c = content as Partial<FaqContent>;
  if (!c || typeof c !== "object") return ["content がオブジェクトではありません"];
  if (!Array.isArray(c.faqs)) return ["faqs が配列ではありません"];
  if (!c.sources || typeof c.sources !== "object") errors.push("sources がありません");

  if (c.faqs.length < 10 || c.faqs.length > 20) {
    errors.push(`FAQ は 10〜20 件の想定です（現在 ${c.faqs.length} 件）`);
  }

  const ids = new Set<string>();
  for (const f of c.faqs as FaqEntry[]) {
    const at = `[${f?.id ?? "?"}]`;
    if (!f.id || !/^[a-z0-9-]+$/.test(f.id)) errors.push(`${at} id は英小文字・数字・ハイフンのみ`);
    if (ids.has(f.id)) errors.push(`${at} id が重複しています`);
    ids.add(f.id);
    if (!(CATEGORIES as readonly string[]).includes(f.category)) errors.push(`${at} category が不正`);
    if (!isScene(f.scene)) errors.push(`${at} scene が不正`);
    if (typeof f.storeSpecific !== "boolean") errors.push(`${at} storeSpecific が boolean ではありません`);
    for (const field of ["title", "body"] as const) {
      for (const l of LOCALES) {
        if (!f[field]?.[l]?.trim()) errors.push(`${at} ${field}.${l} が空です`);
      }
    }
    if (f.staffPhrase) {
      for (const l of LOCALES) {
        if (!f.staffPhrase[l]?.trim()) errors.push(`${at} staffPhrase.${l} が空です`);
      }
    }
    if (!f.aiHint?.trim()) errors.push(`${at} aiHint が空です`);
    if (f.aiHint && f.aiHint.length > 200) errors.push(`${at} aiHint は200文字以内`);
    for (const sid of f.sourceIds ?? []) {
      if (!c.sources?.[sid]) errors.push(`${at} 出典 ${sid} が sources にありません`);
    }
    if (!f.review || !["draft", "reviewed"].includes(f.review.status)) {
      errors.push(`${at} review.status が不正`);
    }
  }

  for (const scene of SCENES) {
    if (!(c.faqs as FaqEntry[]).some((f) => f.scene === scene)) {
      errors.push(`場面 ${scene} の FAQ がありません`);
    }
  }
  return errors;
}
