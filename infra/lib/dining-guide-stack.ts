import * as path from "node:path";
import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  aws_apigatewayv2 as apigw,
  aws_apigatewayv2_integrations as integrations,
  aws_cloudwatch as cloudwatch,
  aws_cloudwatch_actions as cwActions,
  aws_iam as iam,
  aws_lambda as lambda,
  aws_lambda_nodejs as nodejs,
  aws_logs as logs,
  aws_s3 as s3,
  aws_s3_deployment as s3deploy,
  aws_sns as sns,
  aws_sns_subscriptions as subs,
  type StackProps,
} from "aws-cdk-lib";
import type { Construct } from "constructs";

export interface DiningGuideStackProps extends StackProps {
  /** Amplify の公開URLなど。CORS で許可するオリジン */
  allowedOrigins: string[];
  bedrockModelId: string;
  aiEnabled: boolean;
  /** 1日の AI 質問数がこれを超えたら通知（費用超過の早期検知） */
  dailyAskAlarmThreshold: number;
  alertEmail?: string;
}

const root = path.join(__dirname, "../..");

/**
 * スライド17のサーバーレス構成:
 *   API Gateway (HTTP API) + Lambda + Amazon Bedrock + S3 + CloudWatch
 * フロントエンド（React）は Amplify Hosting で配信する（README 参照）。
 */
export class DiningGuideStack extends Stack {
  constructor(scope: Construct, id: string, props: DiningGuideStackProps) {
    super(scope, id, props);

    /* ---- S3: 登録済みの多言語原稿 ---- */
    const bucket = new s3.Bucket(this, "ContentBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true, // 原稿の誤更新から戻せるように
      removalPolicy: RemovalPolicy.RETAIN,
    });
    new s3deploy.BucketDeployment(this, "DeployContent", {
      destinationBucket: bucket,
      sources: [s3deploy.Source.asset(path.join(root, "shared/content"))],
      prune: false,
    });

    /* ---- Lambda ---- */
    const logGroup = new logs.LogGroup(this, "ApiLogs", {
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const fn = new nodejs.NodejsFunction(this, "ApiFunction", {
      entry: path.join(root, "api/src/handler.ts"),
      handler: "handler",
      projectRoot: root,
      depsLockFilePath: path.join(root, "package-lock.json"),
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(10),
      logGroup,
      environment: {
        AI_MODE: "bedrock",
        AI_ENABLED: String(props.aiEnabled),
        BEDROCK_MODEL_ID: props.bedrockModelId,
        CONTENT_BUCKET: bucket.bucketName,
        CONTENT_KEY: "faq.json",
        MAX_RESULTS: "2",
      },
      bundling: { minify: true, sourceMap: true, target: "node22" },
    });
    bucket.grantRead(fn);

    // Nova Micro をクロスリージョン推論プロファイル経由で呼ぶため、
    // 推論プロファイルと各リージョンの基盤モデルの両方を許可する
    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: [
          `arn:aws:bedrock:*::foundation-model/amazon.nova-*`,
          `arn:aws:bedrock:${this.region}:${this.account}:inference-profile/*`,
        ],
      }),
    );

    /* ---- API Gateway (HTTP API) ---- */
    const api = new apigw.HttpApi(this, "HttpApi", {
      apiName: "fukuoka-dining-guide",
      corsPreflight: {
        allowOrigins: props.allowedOrigins,
        allowMethods: [apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.POST],
        allowHeaders: ["content-type"],
        maxAge: Duration.hours(1),
      },
    });
    const integration = new integrations.HttpLambdaIntegration("ApiIntegration", fn);
    api.addRoutes({ path: "/ask", methods: [apigw.HttpMethod.POST], integration });
    api.addRoutes({ path: "/events", methods: [apigw.HttpMethod.POST], integration });
    api.addRoutes({ path: "/health", methods: [apigw.HttpMethod.GET], integration });

    // API 全体のスロットリング（濫用・費用超過対策）
    const stage = api.defaultStage?.node.defaultChild as apigw.CfnStage;
    stage.defaultRouteSettings = { throttlingRateLimit: 5, throttlingBurstLimit: 10 };

    /* ---- CloudWatch: 監視 ---- */
    const topic = new sns.Topic(this, "AlertTopic");
    if (props.alertEmail) topic.addSubscription(new subs.EmailSubscription(props.alertEmail));

    // AI 質問数（ログから集計）
    const askMetricFilter = new logs.MetricFilter(this, "AskCountFilter", {
      logGroup,
      metricNamespace: "FukuokaDiningGuide",
      metricName: "AskCount",
      filterPattern: logs.FilterPattern.stringValue("$.kind", "=", "ask"),
      metricValue: "1",
      defaultValue: 0,
    });
    new cloudwatch.Alarm(this, "AskVolumeAlarm", {
      alarmDescription: "1日の AI 質問数がしきい値を超えました。濫用の可能性があれば AI_ENABLED=false で停止してください。",
      metric: askMetricFilter.metric({ statistic: "Sum", period: Duration.days(1) }),
      threshold: props.dailyAskAlarmThreshold,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    }).addAlarmAction(new cwActions.SnsAction(topic));

    new cloudwatch.Alarm(this, "ErrorAlarm", {
      alarmDescription: "API の Lambda でエラーが発生しています。",
      metric: fn.metricErrors({ period: Duration.minutes(5) }),
      threshold: 5,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    }).addAlarmAction(new cwActions.SnsAction(topic));

    new CfnOutput(this, "ApiUrl", { value: api.apiEndpoint, description: "VITE_API_BASE_URL に設定する" });
    new CfnOutput(this, "ContentBucketName", { value: bucket.bucketName });
    new CfnOutput(this, "FunctionName", { value: fn.functionName });
  }
}
