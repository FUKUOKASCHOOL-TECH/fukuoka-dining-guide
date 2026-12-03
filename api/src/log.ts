/**
 * 構造化ログ（CloudWatch Logs Insights で集計する）。
 * 方針: 質問の全文や個人を識別できる情報は記録しない。
 * 記録するのは件数・言語・選ばれた FAQ ID・処理時間などに限る。
 */
export type LogRecord =
  | {
      kind: "ask";
      locale: string;
      questionLength: number;
      status: string;
      faqIds: string[];
      mode: string;
      latencyMs: number;
    }
  | {
      kind: "event";
      type: string;
      locale: string;
      src?: string;
      faqId?: string;
      scene?: string;
      resultCount?: number;
    }
  | { kind: "warn" | "error"; message: string; detail?: string };

export function log(record: LogRecord): void {
  const line = JSON.stringify({ app: "fdg", ...record });
  if (record.kind === "error") console.error(line);
  else console.log(line);
}
