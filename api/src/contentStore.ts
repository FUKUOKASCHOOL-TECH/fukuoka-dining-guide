import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { bundledContent, validateContent, type FaqContent } from "@fdg/shared";
import type { ApiConfig } from "./config";
import { log } from "./log";

const CACHE_TTL_MS = 5 * 60 * 1000;

let cache: { content: FaqContent; loadedAt: number } | undefined;
let s3: S3Client | undefined;

/**
 * 登録済みの多言語原稿を取得する。
 * - CONTENT_BUCKET があれば S3 から読み、5分キャッシュ（原稿更新を Lambda の再デプロイなしで反映）
 * - S3 の取得・検証に失敗したら同梱原稿にフォールバック
 */
export async function getContent(config: ApiConfig): Promise<FaqContent> {
  if (!config.contentBucket) return bundledContent;
  if (cache && Date.now() - cache.loadedAt < CACHE_TTL_MS) return cache.content;

  try {
    s3 ??= new S3Client({});
    const res = await s3.send(
      new GetObjectCommand({ Bucket: config.contentBucket, Key: config.contentKey }),
    );
    const text = await res.Body?.transformToString("utf-8");
    const parsed: unknown = JSON.parse(text ?? "");
    const errors = validateContent(parsed);
    if (errors.length > 0) throw new Error(errors.slice(0, 3).join(" / "));
    cache = { content: parsed as FaqContent, loadedAt: Date.now() };
    return cache.content;
  } catch (err) {
    log({ kind: "warn", message: "content_fallback_to_bundled", detail: String(err) });
    return cache?.content ?? bundledContent;
  }
}

/** テスト用 */
export function resetContentCache(): void {
  cache = undefined;
}
