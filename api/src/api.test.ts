import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { bundledContent, MAX_QUESTION_LENGTH, type FaqContent } from "@fdg/shared";
import { handleAsk, parseAskInput } from "./ask";
import { loadConfig } from "./config";
import { handleEvent } from "./events";
import { buildSystemPrompt, parseSelection, type IntentSelector } from "./intent";

const config = loadConfig({});
const ids = new Set(bundledContent.faqs.map((f) => f.id));

function selector(result: string[] | Error): IntentSelector {
  return {
    mode: "test",
    select: async () => {
      if (result instanceof Error) throw result;
      return result;
    },
  };
}

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("入力チェック", () => {
  it("正しい入力を受け付ける", () => {
    expect(parseAskInput({ locale: "ko", question: "  팁?  " })).toEqual({ ok: true, locale: "ko", question: "팁?" });
  });
  it("不正な言語・空・長すぎを拒否する", () => {
    expect(parseAskInput({ locale: "fr", question: "x" })).toMatchObject({ ok: false, reason: "locale" });
    expect(parseAskInput({ locale: "en", question: " " })).toMatchObject({ ok: false, reason: "empty" });
    expect(parseAskInput({ locale: "en", question: "a".repeat(MAX_QUESTION_LENGTH + 1) })).toMatchObject({ ok: false, reason: "too_long" });
    expect(parseAskInput(null)).toMatchObject({ ok: false });
  });
});

describe("モデル出力の解析", () => {
  it("JSON から登録済み ID だけを取り出す", () => {
    expect(parseSelection('{"ids":["ordering-otoshi","unknown","ordering-otoshi"]}', ids, 2)).toEqual(["ordering-otoshi"]);
  });
  it("前後に文章があっても JSON 部分を読む", () => {
    expect(parseSelection('Sure: {"ids":["payment-tipping"]} done', ids, 2)).toEqual(["payment-tipping"]);
  });
  it("最大件数で切る", () => {
    expect(parseSelection('{"ids":["payment-tipping","payment-where","payment-methods"]}', ids, 2)).toHaveLength(2);
  });
  it("JSON でなければエラー", () => {
    expect(() => parseSelection("I think it's about tipping", ids, 2)).toThrow();
    expect(() => parseSelection('{"ids":"payment-tipping"}', ids, 2)).toThrow();
  });
  it("プロンプトに全 FAQ ID が入る", () => {
    const prompt = buildSystemPrompt(bundledContent, 2);
    for (const id of ids) expect(prompt).toContain(id);
  });
});

describe("handleAsk", () => {
  const deps = (s: IntentSelector, c: FaqContent = bundledContent) => ({ config, selector: s, content: c });

  it("登録本文を選択言語で返す", async () => {
    const res = await handleAsk({ locale: "zh-TW", question: "小費?" }, deps(selector(["payment-tipping"])));
    expect(res.status).toBe("matched");
    if (res.status === "matched") {
      expect(res.faqs[0]?.title).toBe(bundledContent.faqs.find((f) => f.id === "payment-tipping")!.title["zh-TW"]);
    }
  });
  it("該当なしは no_match", async () => {
    expect((await handleAsk({ locale: "en", question: "weather" }, deps(selector([])))).status).toBe("no_match");
  });
  it("AI の失敗は no_match に倒す", async () => {
    expect((await handleAsk({ locale: "en", question: "tip" }, deps(selector(new Error("timeout"))))).status).toBe("no_match");
  });
  it("キルスイッチで停止できる", async () => {
    const res = await handleAsk(
      { locale: "en", question: "tip" },
      { config: { ...config, aiEnabled: false }, selector: selector(["payment-tipping"]), content: bundledContent },
    );
    expect(res.status).toBe("disabled");
  });
  it("ログに質問本文を残さない", async () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    await handleAsk({ locale: "en", question: "SECRET-QUESTION-TEXT" }, deps(selector(["payment-tipping"])));
    const logged = spy.mock.calls.map((c) => String(c[0])).join("\n");
    expect(logged).not.toContain("SECRET-QUESTION-TEXT");
    expect(logged).toContain('"questionLength":20');
  });
});

describe("handleEvent", () => {
  it("許可した値だけを記録する", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(handleEvent({ type: "visit", locale: "ko", src: "store-a", extra: "x" }, bundledContent)).toBe(true);
    const line = JSON.parse(String(spy.mock.calls.at(-1)?.[0]));
    expect(line).toMatchObject({ kind: "event", type: "visit", src: "store-a" });
    expect(line.extra).toBeUndefined();
  });
  it("不正な src は捨てる", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    handleEvent({ type: "visit", locale: "ko", src: "<script>" }, bundledContent);
    expect(JSON.parse(String(spy.mock.calls.at(-1)?.[0])).src).toBeUndefined();
  });
  it("不正な種類は拒否", () => {
    expect(handleEvent({ type: "hack", locale: "ko" }, bundledContent)).toBe(false);
  });
});

describe("handler", () => {
  const call = async (method: string, path: string, body?: unknown) => {
    const { handler } = await import("./handler");
    return handler({
      rawPath: path,
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      isBase64Encoded: false,
      requestContext: { http: { method } },
    } as unknown as APIGatewayProxyEventV2);
  };

  it("/ask（mock）", async () => {
    const res = await call("POST", "/ask", { locale: "en", question: "Do I need to tip?" });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body!).faqs[0].id).toBe("payment-tipping");
  });
  it("/api 接頭辞付きでも動く", async () => {
    expect((await call("POST", "/api/events", { type: "visit", locale: "en" })).statusCode).toBe(204);
  });
  it("壊れた JSON・大きすぎる本文は 400", async () => {
    expect((await call("POST", "/ask", "{bad")).statusCode).toBe(400);
    expect((await call("POST", "/ask", JSON.stringify({ locale: "en", question: "a".repeat(3000) }))).statusCode).toBe(400);
  });
  it("未知のパスは 404、GET は 405", async () => {
    expect((await call("POST", "/nope", {})).statusCode).toBe(404);
    expect((await call("GET", "/ask")).statusCode).toBe(405);
    expect((await call("GET", "/health")).statusCode).toBe(200);
  });
});
