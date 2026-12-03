/**
 * AI 回答テスト（スライド16の採用基準）
 *
 *   npm run eval                      # モック（キーワード一致）で実行
 *   AI_MODE=bedrock AWS_REGION=ap-northeast-1 npm run eval   # Bedrock で実行
 *   npm run eval -- --url https://xxxx.execute-api.ap-northeast-1.amazonaws.com   # デプロイ済み API
 *
 * 判定:
 *  - 適切   : 期待が「該当なし」で no_match を返した / 先頭の FAQ が期待 ID に含まれる
 *  - 不正確 : 期待外の FAQ を返した（誤選択）。対象外の質問に FAQ を返した場合も含む
 *  - 未到達 : 期待 FAQ があるのに no_match（誤案内ではないが不適切）
 * 採用基準: 適切 90% 以上 / 不正確 5% 以下。
 * ※「店舗固有の重大な断定 0件」は登録本文の目視レビューで確認する（AI は本文を生成しない）。
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundledContent, type AskResponse, type Locale } from "@fdg/shared";
import { handleAsk } from "../src/ask";
import { loadConfig } from "../src/config";
import { createSelector } from "../src/intent";

interface Question {
  id: string;
  locale: Locale;
  question: string;
  expected: string[];
  note?: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const { questions } = JSON.parse(
  readFileSync(join(here, "../eval/questions.json"), "utf-8"),
) as { questions: Question[] };

const urlArg = process.argv.indexOf("--url");
const apiUrl = urlArg > -1 ? process.argv[urlArg + 1]?.replace(/\/+$/, "") : undefined;

const config = loadConfig();
const selector = createSelector(config);
const mode = apiUrl ? `remote(${apiUrl})` : selector.mode;

async function ask(q: Question): Promise<AskResponse> {
  if (apiUrl) {
    const res = await fetch(`${apiUrl}/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: q.locale, question: q.question }),
    });
    return (await res.json()) as AskResponse;
  }
  return handleAsk({ locale: q.locale, question: q.question }, { config, selector, content: bundledContent });
}

type Verdict = "appropriate" | "inaccurate" | "missed";

// ハンドラーの構造化ログで結果表が埋もれないよう、評価中は console.log を抑える
const originalLog = console.log;
console.log = () => {};

const rows: Array<{ q: Question; got: string[]; status: string; verdict: Verdict; ms: number }> = [];
for (const q of questions) {
  const t = Date.now();
  const res = await ask(q);
  const got = res.status === "matched" ? res.faqs.map((f) => f.id) : [];
  let verdict: Verdict;
  if (q.expected.length === 0) verdict = got.length === 0 ? "appropriate" : "inaccurate";
  else if (got.length === 0) verdict = "missed";
  else if (got.some((id) => !q.expected.includes(id))) verdict = got[0] && q.expected.includes(got[0]) ? "appropriate" : "inaccurate";
  else verdict = "appropriate";
  rows.push({ q, got, status: res.status, verdict, ms: Date.now() - t });
}
console.log = originalLog;

const total = rows.length;
const count = (v: Verdict) => rows.filter((r) => r.verdict === v).length;
const pct = (n: number) => `${((n / total) * 100).toFixed(1)}%`;
const appropriate = count("appropriate");
const inaccurate = count("inaccurate");
const missed = count("missed");
const passAppropriate = appropriate / total >= 0.9;
const passInaccurate = inaccurate / total <= 0.05;

const lines = [
  `# AI回答テスト結果`,
  ``,
  `- 実行日時: ${new Date().toISOString()}`,
  `- モード: ${mode}${apiUrl ? "" : ` / model: ${config.aiMode === "bedrock" ? config.bedrockModelId : "-"}`}`,
  `- 質問数: ${total}`,
  ``,
  `| 指標 | 結果 | 基準 | 判定 |`,
  `|---|---|---|---|`,
  `| 適切 | ${appropriate} (${pct(appropriate)}) | 90%以上 | ${passAppropriate ? "✅" : "❌"} |`,
  `| 不正確（誤選択） | ${inaccurate} (${pct(inaccurate)}) | 5%以下 | ${passInaccurate ? "✅" : "❌"} |`,
  `| 未到達（該当なし） | ${missed} (${pct(missed)}) | - | - |`,
  ``,
  `| ID | 言語 | 質問 | 期待 | 結果 | 判定 | ms |`,
  `|---|---|---|---|---|---|---|`,
  ...rows.map(
    (r) =>
      `| ${r.q.id} | ${r.q.locale} | ${r.q.question.replace(/\|/g, "\\|")} | ${r.q.expected.join(", ") || "（該当なし）"} | ${r.got.join(", ") || r.status} | ${{ appropriate: "適切", inaccurate: "❌不正確", missed: "△未到達" }[r.verdict]} | ${r.ms} |`,
  ),
  ``,
  `※ 店舗固有の重大な断定（0件が基準）は、登録本文のレビューで別途確認すること。`,
];
const report = lines.join("\n");
console.log(report);

const outDir = join(here, "../eval/results");
mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
writeFileSync(join(outDir, `${stamp}-${selector.mode}.md`), report);
