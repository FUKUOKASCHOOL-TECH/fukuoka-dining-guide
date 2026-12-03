import { SRC_PATTERN, type AskResponse, type EventRequest, type Locale } from "@fdg/shared";
import { safeStorage } from "./storage";

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "/api";

export async function ask(locale: Locale, question: string): Promise<AskResponse> {
  const res = await fetch(`${BASE}/ask`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ locale, question }),
  });
  if (res.status === 400) return (await res.json()) as AskResponse;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as AskResponse;
}

const SRC_KEY = "fdg.src";
const VISIT_KEY = "fdg.visited";

/** QR の識別子（?src=store-a）を取り出してセッションに保持し、URL からは消す */
export function captureSource(): string {
  const url = new URL(window.location.href);
  const src = url.searchParams.get("src");
  if (src && SRC_PATTERN.test(src)) {
    safeStorage.set("session", SRC_KEY, src);
  }
  if (url.searchParams.has("src")) {
    url.searchParams.delete("src");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  return safeStorage.get("session", SRC_KEY) ?? "direct";
}

/** 利用状況の記録。失敗しても画面には影響させない */
export function track(event: Omit<EventRequest, "src">): void {
  const src = safeStorage.get("session", SRC_KEY) ?? "direct";
  try {
    void fetch(`${BASE}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...event, src }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* noop */
  }
}

/** セッションごとに1回だけ visit を送る */
export function trackVisitOnce(locale: Locale): void {
  if (safeStorage.get("session", VISIT_KEY)) return;
  safeStorage.set("session", VISIT_KEY, "1");
  track({ type: "visit", locale });
}
