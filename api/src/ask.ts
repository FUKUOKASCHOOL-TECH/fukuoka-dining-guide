import {
  findFaq,
  isLocale,
  localizeFaq,
  MAX_QUESTION_LENGTH,
  type AskResponse,
  type FaqContent,
  type Locale,
} from "@fdg/shared";
import type { ApiConfig } from "./config";
import type { IntentSelector } from "./intent";
import { log } from "./log";

export type AskInput =
  | { ok: true; locale: Locale; question: string }
  | { ok: false; reason: string };

/** 入力チェック（不正形式は AI を呼ばずに「対応不可」で返す） */
export function parseAskInput(body: unknown): AskInput {
  if (!body || typeof body !== "object") return { ok: false, reason: "body" };
  const { locale, question } = body as Record<string, unknown>;
  if (!isLocale(locale)) return { ok: false, reason: "locale" };
  if (typeof question !== "string") return { ok: false, reason: "question" };
  const trimmed = question.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (trimmed.length === 0) return { ok: false, reason: "empty" };
  if (trimmed.length > MAX_QUESTION_LENGTH) return { ok: false, reason: "too_long" };
  return { ok: true, locale, question: trimmed };
}

export async function handleAsk(
  body: unknown,
  deps: { config: ApiConfig; selector: IntentSelector; content: FaqContent },
): Promise<AskResponse> {
  const started = Date.now();
  const input = parseAskInput(body);
  if (!input.ok) {
    log({
      kind: "ask",
      locale: "unknown",
      questionLength: 0,
      status: `invalid:${input.reason}`,
      faqIds: [],
      mode: deps.selector.mode,
      latencyMs: 0,
    });
    return { status: "invalid", reason: input.reason };
  }

  const record = (status: string, faqIds: string[]) =>
    log({
      kind: "ask",
      locale: input.locale,
      questionLength: input.question.length,
      status,
      faqIds,
      mode: deps.selector.mode,
      latencyMs: Date.now() - started,
    });

  if (!deps.config.aiEnabled) {
    record("disabled", []);
    return { status: "disabled" };
  }

  let ids: string[];
  try {
    ids = await deps.selector.select(input.question, deps.content);
  } catch (err) {
    // 形式不正・タイムアウトなどは「該当なし」の定型案内に倒す（誤案内より安全）
    log({ kind: "error", message: "intent_failed", detail: String(err) });
    record("error", []);
    return { status: "no_match" };
  }

  const faqs = ids
    .map((id) => findFaq(deps.content, id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .map((f) => localizeFaq(deps.content, f, input.locale));

  if (faqs.length === 0) {
    record("no_match", []);
    return { status: "no_match" };
  }
  record("matched", faqs.map((f) => f.id));
  return { status: "matched", faqs };
}
