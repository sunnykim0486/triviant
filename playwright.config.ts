import { defineConfig } from "@playwright/test";

/**
 * E2E runs against a production build in Mock AI mode (no API keys needed).
 * Run `npm run build` first, then `npm run test:e2e`.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: 1,
  use: {
    baseURL: "http://localhost:3100",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npx next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 60_000,
    env: { AI_PROVIDER: "mock" },
  },
});
