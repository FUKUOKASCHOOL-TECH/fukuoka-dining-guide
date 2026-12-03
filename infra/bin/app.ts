#!/usr/bin/env node
import { App } from "aws-cdk-lib";
import { DiningGuideStack } from "../lib/dining-guide-stack";

const app = new App();
const ctx = (key: string) => app.node.tryGetContext(key);

const origins = String(ctx("allowedOrigins") ?? "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

new DiningGuideStack(app, "FukuokaDiningGuide", {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION ?? "ap-northeast-1" },
  allowedOrigins: origins,
  bedrockModelId: ctx("bedrockModelId") ?? "apac.amazon.nova-micro-v1:0",
  aiEnabled: String(ctx("aiEnabled") ?? "true") !== "false",
  dailyAskAlarmThreshold: Number(ctx("dailyAskAlarmThreshold") ?? 500),
  alertEmail: ctx("alertEmail") || undefined,
  tags: { project: "fukuoka-dining-guide" },
});
