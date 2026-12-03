# デプロイ手順

リージョンは **東京（ap-northeast-1）** を想定しています。

## 0. 事前準備

- AWS アカウントと、CDK を実行できる IAM 権限
- AWS CLI の認証設定（`aws configure` や `aws sso login`）
- Node.js 20 以上

## 1. Bedrock のモデルアクセスを確認する

1. AWS コンソール → Amazon Bedrock → **モデルアクセス**（東京リージョン）
2. **Amazon Nova Micro** が利用可能になっていることを確認（必要なら有効化）
3. 東京からはクロスリージョン推論プロファイル `apac.amazon.nova-micro-v1:0` を使います。
   コンソールの「推論プロファイル」で ID を確認し、異なる場合は `infra/cdk.json` の `bedrockModelId` を書き換えてください。

> モデルの提供状況・単価はリージョンや時期で変わります。デプロイ前に公式の料金ページで確認し、
> 実測のトークン数で月額コストを再試算してください。

## 2. API・Lambda・S3 をデプロイする

```bash
npm install
cd infra
npx cdk bootstrap            # アカウント・リージョンごとに初回のみ
npx cdk deploy -c alertEmail=you@example.com
```

完了すると次のように出力されます。

```
Outputs:
FukuokaDiningGuide.ApiUrl = https://xxxx.execute-api.ap-northeast-1.amazonaws.com
```

動作確認:

```bash
curl https://xxxx.execute-api.ap-northeast-1.amazonaws.com/health
curl -X POST https://xxxx.execute-api.ap-northeast-1.amazonaws.com/ask \
  -H 'content-type: application/json' \
  -d '{"locale":"ko","question":"주문하지 않은 요리가 나왔어요. 돈을 내야 하나요?"}'
```

`alertEmail` を指定した場合は、SNS から届く確認メールのリンクを開いてください。

## 3. フロントエンドを Amplify Hosting に公開する

1. AWS コンソール → AWS Amplify → **新しいアプリを作成** → GitHub を選び、このリポジトリと `main` ブランチを接続
2. 「モノレポ」にチェックし、アプリのルートに `web` を指定（リポジトリ直下の `amplify.yml` が使われます）
3. **環境変数**に `VITE_API_BASE_URL` = 手順2の `ApiUrl` を追加
4. **書き換えとリダイレクト**に、SPA 用のルールを追加

   | 送信元 | ターゲット | タイプ |
   |---|---|---|
   | `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp)$)([^.]+$)/>` | `/index.html` | 200（リライト） |

5. デプロイ後の URL（例: `https://main.xxxx.amplifyapp.com`）を控える

## 4. CORS を公開 URL に絞る

```bash
cd infra
npx cdk deploy -c allowedOrigins=https://main.xxxx.amplifyapp.com,http://localhost:5173
```

## 5. QR の掲示物を作る

公開 URL の `/poster?src=store-a` を開き、識別子と公開 URL を確認して印刷します。
**店舗の承認なく掲示しないでください。** 識別子は店舗ごとに変え（例: `store-a`, `store-b`）、アクセス数の集計にだけ使います。

## AI 機能を止める（キルスイッチ）

費用の異常や誤案内が見つかったときは、AI だけを止められます（ガイドと検索は動き続けます）。

```bash
cd infra
npx cdk deploy -c aiEnabled=false
```

急ぐ場合は、Lambda コンソールで環境変数 `AI_ENABLED` を `false` に変更しても即座に反映されます。

## 削除

```bash
cd infra && npx cdk destroy
```

原稿の S3 バケットは誤削除を防ぐため残ります。不要ならコンソールから削除してください。
