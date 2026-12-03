import {
  EVENT_TYPES,
  isLocale,
  isScene,
  SRC_PATTERN,
  type EventType,
  type FaqContent,
} from "@fdg/shared";
import { log } from "./log";

/**
 * 利用状況の記録（QR 経由アクセス数・ガイド閲覧・検索のヒット件数）。
 * 許可した値だけを記録し、それ以外は捨てる。
 */
export function handleEvent(body: unknown, content: FaqContent): boolean {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  if (!(EVENT_TYPES as readonly string[]).includes(b.type as string)) return false;
  if (!isLocale(b.locale)) return false;

  const src = typeof b.src === "string" && SRC_PATTERN.test(b.src) ? b.src : undefined;
  const faqId =
    typeof b.faqId === "string" && content.faqs.some((f) => f.id === b.faqId) ? b.faqId : undefined;
  const scene = isScene(b.scene) ? b.scene : undefined;
  const resultCount =
    typeof b.resultCount === "number" && Number.isInteger(b.resultCount) && b.resultCount >= 0
      ? Math.min(b.resultCount, 100)
      : undefined;

  log({ kind: "event", type: b.type as EventType, locale: b.locale, src, faqId, scene, resultCount });
  return true;
}
