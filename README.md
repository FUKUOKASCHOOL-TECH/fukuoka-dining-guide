# Fukuoka Dining Guide

外国人観光客向け 飲食店マナー案内Webアプリ。
**迷ったときに、その場で、使い慣れた言語で。**

飲食店に掲示した共通QRを読むと、韓国語・繁体字・英語で「入店前／注文時／食事中／会計時」の案内を確認できます。生成AIは**質問の意図から登録済みFAQを選ぶだけ**で、説明文は生成しません（誤案内を抑えるため）。

| 機能 | 内容 |
|---|---|
| 場面別マナーガイド | 4場面 × FAQ 19件。店舗ごとに異なる内容には「店舗へ確認」を必ず表示 |
| 多言語表示 | 한국어 / 繁體中文 / English（＋原文確認用の日本語） |
| AIチャット（試作） | Amazon Bedrock（Nova Micro）が FAQ ID を選び、Lambda が登録本文・出典・確認文を返す |
| 共通QRコード | `/poster` で識別子付きQRの掲示物を作成・印刷 |
| 簡易FAQ検索 | 3条件比較用の部分一致検索 |
| 店員に見せる確認文 | 日本語の確認文を全画面で表示 |
| 利用状況の記録 | QR経由アクセス数・閲覧・AI質問数を CloudWatch に記録（質問の全文は保存しない） |
| AI回答テスト | 24問で適切率・不正確率を判定するスクリプト |

## 構成

```
QR／スマホ → React（Amplify Hosting）
                 │  POST /ask, /events
                 ▼
           API Gateway（HTTP API）+ Lambda ──► Amazon Bedrock（AI質問時のみ）
                 │                         └─► S3（登録済みの多言語原稿）
                 ▼
             CloudWatch（ログ・質問数・エラー監視）
```

```
shared/   型・FAQ原稿（content/faq.json）・検索・原稿チェック
api/      Lambda（意図推定・イベント記録）、ローカル開発サーバー、AI回答テスト
web/      React（Vite + TypeScript）
infra/    AWS CDK（API Gateway / Lambda / S3 / CloudWatch / IAM）
docs/     運用・テスト手順
```

## ローカルで動かす

Node.js 20 以上が必要です。

```bash
npm install
npm run dev          # API: http://localhost:8787 / Web: http://localhost:5173
```

ローカルでは AI がモック（キーワード一致）で動くため、AWS アカウントは不要です。
Bedrock を使う場合は AWS の認証情報を設定してから実行します。

```bash
AI_MODE=bedrock AWS_REGION=ap-northeast-1 npm run dev -w api
```

| 画面 | URL |
|---|---|
| 言語選択 → ホーム | `/` （`?src=store-a` 付きで QR 経由を再現） |
| 場面別ガイド | `/guide/before` `ordering` `during` `payment` |
| AIチャット | `/ask` |
| キーワード検索 | `/search` |
| 掲示物（QR）作成 | `/poster?src=store-a` |

## テスト

```bash
npm test                  # ユニットテスト
npm run typecheck         # 型チェック
npm run validate:content  # 原稿チェック（件数・4言語の欠け・出典ID など）
npm run eval              # AI回答テスト（既定はモック）
AI_MODE=bedrock AWS_REGION=ap-northeast-1 npm run eval   # Bedrock で判定
npm run eval -- --url https://xxxx.execute-api.ap-northeast-1.amazonaws.com  # デプロイ済み API
```

採用基準（スライド16）は **適切 90% 以上・不正確 5% 以下**。結果は `api/eval/results/` に Markdown で保存されます。
モックは意図理解をしないため基準に届きません（参考値：適切 66.7%）。この差が、AI 条件とキーワード条件を比べる材料になります。

## デプロイ

詳しくは [docs/deploy.md](docs/deploy.md) を参照してください。

1. Bedrock のモデルアクセスで **Amazon Nova Micro** を有効化（東京リージョン）
2. `cd infra && npx cdk bootstrap && npx cdk deploy` → 出力された `ApiUrl` を控える
3. Amplify Hosting でこのリポジトリを接続（モノレポ、`appRoot: web`）し、環境変数 `VITE_API_BASE_URL` に `ApiUrl` を設定
4. `npx cdk deploy -c allowedOrigins=https://main.xxxx.amplifyapp.com` で CORS を Amplify の URL に絞る

## 原稿（FAQ）の更新

`shared/content/faq.json` が唯一の原稿です。日本語を原文として、韓国語・繁体字・英語を管理します。

- **現在の19件はすべて `draft`（試作用）です。** 公開前に内容と翻訳を確認し、`review.status` を `reviewed` に変更してください。
- 出典が未確認の9件は画面に「出典確認中」と表示されます（`npm run validate:content` で一覧を確認できます）。
- 店舗ごとに異なる内容は `storeSpecific: true` にすると、「店舗へ確認」が自動で表示されます。
- 更新後は `npm run validate:content` を実行し、`cdk deploy`（S3 の原稿を更新）と Amplify の再ビルドを行います。

## 安全のための設計

- AI は FAQ ID だけを返し、本文は登録原稿から表示（自由生成による誤案内を防ぐ）
- 未登録の ID や形式不正の出力、タイムアウトは「該当なし」の定型案内に倒す
- 質問は200文字まで、本文は2KBまで、API 全体で 5 req/s（バースト10）に制限
- `AI_ENABLED=false` で AI 機能だけを即停止できる（キルスイッチ）
- 会員登録なし。ログには質問の文字数・言語・選ばれた FAQ ID のみを記録し、全文は保存しない
- 1日の AI 質問数・Lambda エラーのアラームを用意（`alertEmail` でメール通知）
