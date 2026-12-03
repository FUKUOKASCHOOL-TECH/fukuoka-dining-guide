import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["shared/src/**/*.test.ts", "api/src/**/*.test.ts", "web/src/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
