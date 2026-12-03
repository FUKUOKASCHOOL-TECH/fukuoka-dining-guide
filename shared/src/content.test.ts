import { describe, expect, it } from "vitest";
import { bundledContent, localizeFaq, validateContent } from "./content";
import { mockSelectFaqIds, searchFaqs } from "./search";
import { SCENES } from "./types";

describe("原稿", () => {
  it("構造チェックを通る", () => {
    expect(validateContent(bundledContent)).toEqual([]);
  });

  it("4場面すべてに FAQ がある", () => {
    for (const scene of SCENES) {
      expect(bundledContent.faqs.some((f) => f.scene === scene)).toBe(true);
    }
  });

  it("壊れた原稿を検出する", () => {
    const broken = structuredClone(bundledContent);
    broken.faqs[0]!.title.ko = "";
    broken.faqs[1]!.id = broken.faqs[0]!.id;
    broken.faqs[2]!.sourceIds = ["missing"];
    const errors = validateContent(broken);
    expect(errors.some((e) => e.includes("title.ko"))).toBe(true);
    expect(errors.some((e) => e.includes("重複"))).toBe(true);
    expect(errors.some((e) => e.includes("missing"))).toBe(true);
  });

  it("言語別に絞り込み、確認文は日本語と意味を持つ", () => {
    const faq = bundledContent.faqs.find((f) => f.id === "ordering-otoshi")!;
    const ko = localizeFaq(bundledContent, faq, "ko");
    expect(ko.title).toBe(faq.title.ko);
    expect(ko.staffPhrase?.ja).toBe(faq.staffPhrase?.ja);
    expect(ko.staffPhrase?.meaning).toBe(faq.staffPhrase?.ko);
    expect(ko.storeSpecific).toBe(true);
    expect(ko.sources.length).toBeGreaterThan(0);
  });
});

describe("簡易FAQ検索", () => {
  it("選択言語で部分一致する", () => {
    expect(searchFaqs(bundledContent, "en", "tip")[0]?.id).toBe("payment-tipping");
    expect(searchFaqs(bundledContent, "ko", "식권")[0]?.id).toBe("ordering-ticket-machine");
    expect(searchFaqs(bundledContent, "zh-TW", "刷卡")[0]?.id).toBe("payment-methods");
  });

  it("全角・大文字の揺れを吸収する", () => {
    expect(searchFaqs(bundledContent, "en", "ＴＩＰ")[0]?.id).toBe("payment-tipping");
  });

  it("空の検索語は結果なし", () => {
    expect(searchFaqs(bundledContent, "en", "   ")).toEqual([]);
  });
});

describe("モック意図推定", () => {
  it("キーワードで候補を返す", () => {
    expect(mockSelectFaqIds(bundledContent, "주문하지 않은 요리가 나왔어요")).toContain("ordering-otoshi");
  });
  it("対象外は空", () => {
    expect(mockSelectFaqIds(bundledContent, "What's the weather tomorrow?")).toEqual([]);
  });
});
