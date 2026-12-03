# 運用・集計

## 記録している項目

Lambda のログ（CloudWatch Logs）に、1行1件の JSON で記録します。**質問の全文・IP アドレス・個人を識別する情報は記録しません。**

| kind | 主な項目 | 用途 |
|---|---|---|
| `ask` | locale, questionLength, status, faqIds, latencyMs | AI 質問数・該当なし率・応答時間 |
| `event` (type=visit) | locale, src | QR 経由のアクセス数（セッションごとに1回） |
| `event` (type=guide_view / faq_view) | scene, faqId | よく見られる案内 |
| `event` (type=search) | resultCount | 検索の0件率（検索語は送らない） |

## CloudWatch Logs Insights のクエリ例

ロググループ `FukuokaDiningGuide-ApiLogs...` を選んで実行します。

**QR 識別子ごとのアクセス数**

```
filter kind = "event" and type = "visit"
| stats count(*) as visits by src
| sort visits desc
```

**AI 質問数と結果の内訳（言語別）**

```
filter kind = "ask"
| stats count(*) as asks by locale, status
```

**よく選ばれた FAQ**

```
filter kind = "ask" and status = "matched"
| stats count(*) as n by faqIds.0
| sort n desc
```

**日別の AI 質問数・平均応答時間**

```
filter kind = "ask"
| stats count(*) as asks, avg(latencyMs) as avgMs by bin(1d)
```

**検索の0件率**

```
filter kind = "event" and type = "search"
| stats count(*) as searches, sum(resultCount = 0) as zeroHits
```

## アラーム

| アラーム | 条件 | 対応 |
|---|---|---|
| AskVolumeAlarm | 1日の AI 質問数 > `dailyAskAlarmThreshold`（既定500） | 濫用ならキルスイッチで停止。正常な増加ならしきい値を見直す |
| ErrorAlarm | 5分間の Lambda エラー > 5 | ログの `kind = "error"` を確認 |

AWS の請求アラーム（AWS Budgets）も別途設定しておくと安心です。

## 誤案内が見つかったとき

1. 該当 FAQ を `shared/content/faq.json` で修正する（すぐ直せない場合はその FAQ を削除して公開を止める）
2. `npm run validate:content` → `cd infra && npx cdk deploy`（Lambda は5分以内に S3 の新しい原稿を読み込む）
3. Amplify を再ビルドして画面側の原稿も更新する
