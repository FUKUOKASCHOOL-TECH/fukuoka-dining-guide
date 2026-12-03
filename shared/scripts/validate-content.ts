/**
 * 原稿チェック: npm run validate:content
 * 公開前に必ず実行する。draft のままの件数も表示する。
 */
import { bundledContent, validateContent } from "../src/index";

const errors = validateContent(bundledContent);
const drafts = bundledContent.faqs.filter((f) => f.review.status === "draft");
const noSource = bundledContent.faqs.filter((f) => f.sourceIds.length === 0);

console.log(`FAQ: ${bundledContent.faqs.length} 件`);
console.log(`未確認(draft): ${drafts.length} 件`);
console.log(`出典確認中: ${noSource.length} 件 → ${noSource.map((f) => f.id).join(", ") || "なし"}`);

if (errors.length > 0) {
  console.error("\n❌ エラー");
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log("\n✅ 構造チェック OK");
