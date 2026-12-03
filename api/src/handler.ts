import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { handleAsk } from "./ask";
import { loadConfig } from "./config";
import { getContent } from "./contentStore";
import { handleEvent } from "./events";
import { createSelector } from "./intent";
import { log } from "./log";

const config = loadConfig();
const selector = createSelector(config);

/** リクエスト本文の上限（API の濫用対策） */
const MAX_BODY_BYTES = 2048;

function json(statusCode: number, body: unknown): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    body: JSON.stringify(body),
  };
}

function parseBody(event: APIGatewayProxyEventV2): unknown {
  if (!event.body) return undefined;
  const raw = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf-8") : event.body;
  if (Buffer.byteLength(raw, "utf-8") > MAX_BODY_BYTES) throw new Error("too_large");
  return JSON.parse(raw);
}

/** API Gateway (HTTP API) から呼ばれる単一の Lambda */
export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> {
  const method = event.requestContext?.http?.method ?? "GET";
  const path = (event.rawPath ?? "/").replace(/^\/api/, "").replace(/\/+$/, "") || "/";

  try {
    if (method === "GET" && path === "/health") {
      return json(200, { ok: true, aiEnabled: config.aiEnabled, mode: selector.mode });
    }
    if (method !== "POST") return json(405, { error: "method_not_allowed" });

    let body: unknown;
    try {
      body = parseBody(event);
    } catch {
      return json(400, { status: "invalid", reason: "body" });
    }

    const content = await getContent(config);
    if (path === "/ask") {
      const result = await handleAsk(body, { config, selector, content });
      return json(result.status === "invalid" ? 400 : 200, result);
    }
    if (path === "/events") {
      return handleEvent(body, content)
        ? { statusCode: 204 }
        : json(400, { error: "invalid_event" });
    }
    return json(404, { error: "not_found" });
  } catch (err) {
    log({ kind: "error", message: "unhandled", detail: String(err) });
    return json(500, { error: "internal_error" });
  }
}
