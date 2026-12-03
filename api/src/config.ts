export type AiMode = "bedrock" | "mock";

export interface ApiConfig {
  /** bedrock = Amazon Bedrock で意図推定 / mock = キーワード一致（ローカル・テスト用） */
  aiMode: AiMode;
  /** false で AI 機能を停止（費用超過・異常時のキルスイッチ） */
  aiEnabled: boolean;
  bedrockModelId: string;
  bedrockTimeoutMs: number;
  /** 未設定なら同梱の原稿を使う */
  contentBucket?: string;
  contentKey: string;
  /** 1回の質問で返す FAQ の最大件数 */
  maxResults: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return {
    aiMode: env.AI_MODE === "bedrock" ? "bedrock" : "mock",
    aiEnabled: env.AI_ENABLED !== "false",
    // 東京リージョンからはクロスリージョン推論プロファイル（apac.）経由で呼び出す
    bedrockModelId: env.BEDROCK_MODEL_ID || "apac.amazon.nova-micro-v1:0",
    bedrockTimeoutMs: Number(env.BEDROCK_TIMEOUT_MS) || 8000,
    contentBucket: env.CONTENT_BUCKET || undefined,
    contentKey: env.CONTENT_KEY || "faq.json",
    maxResults: Math.min(Math.max(Number(env.MAX_RESULTS) || 2, 1), 3),
  };
}
