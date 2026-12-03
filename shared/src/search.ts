import type { FaqContent, FaqEntry, Locale } from "./types";

/** 全角・半角、大文字・小文字の揺れを吸収する */
export function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * 比較用の簡易FAQ検索（スライド11・15の「FAQ検索」条件）。
 * 選択言語のタイトル・本文・キーワードに対する単純な部分一致。
 * 意図理解は行わない（それを AI チャットと比較するため）。
 */
export function searchFaqs(content: FaqContent, locale: Locale, query: string): FaqEntry[] {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (terms.length === 0) return [];

  const scored = content.faqs
    .map((faq) => {
      const title = normalize(faq.title[locale]);
      const haystack = normalize(
        [faq.title[locale], faq.body[locale], ...(faq.keywords[locale] ?? [])].join(" "),
      );
      let score = 0;
      for (const term of terms) {
        if (!haystack.includes(term)) return { faq, score: 0 };
        score += title.includes(term) ? 2 : 1;
      }
      return { faq, score };
    })
    .filter((r) => r.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((r) => r.faq);
}

/**
 * モックの意図推定。Bedrock を使わずにローカル開発・テストを回すためのもの。
 * 全言語のキーワードとの一致数で候補を選ぶ。
 */
export function mockSelectFaqIds(content: FaqContent, question: string, max = 2): string[] {
  const q = normalize(question);
  if (!q) return [];
  const scored = content.faqs
    .map((faq) => {
      let score = 0;
      for (const words of Object.values(faq.keywords)) {
        for (const w of words ?? []) {
          if (q.includes(normalize(w))) score += 1;
        }
      }
      return { id: faq.id, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored[0]?.score ?? 0;
  // 最高点に近い候補だけ返す（低い一致は誤選択のもとになる）
  return scored.filter((r) => r.score >= Math.max(1, top - 1)).slice(0, max).map((r) => r.id);
}
