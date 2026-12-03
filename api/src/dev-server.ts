/**
 * ローカル開発用サーバー（npm run dev）。
 * Lambda ハンドラーを Node の http サーバーで包んで http://localhost:8787 で動かす。
 * 既定は AI_MODE=mock。Bedrock を試すときは AWS 認証情報を設定して
 *   AI_MODE=bedrock AWS_REGION=ap-northeast-1 npm run dev -w api
 */
import { createServer } from "node:http";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { handler } from "./handler";

const PORT = Number(process.env.PORT) || 8787;

createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  const event = {
    rawPath: url.pathname,
    body: chunks.length ? Buffer.concat(chunks).toString("utf-8") : undefined,
    isBase64Encoded: false,
    requestContext: { http: { method: req.method ?? "GET" } },
  } as unknown as APIGatewayProxyEventV2;

  const result = await handler(event);
  res.writeHead(result.statusCode ?? 200, result.headers as Record<string, string>);
  res.end(result.body ?? "");
}).listen(PORT, () => {
  console.log(`API dev server: http://localhost:${PORT}  (AI_MODE=${process.env.AI_MODE ?? "mock"})`);
});
