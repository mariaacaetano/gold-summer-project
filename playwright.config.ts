import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3099" },
  webServer: {
    command: "npm run start -- -p 3099",
    url: "http://localhost:3099",
    timeout: 60000,
    env: {
      APP_URL: "http://localhost:3099",
      DATABASE_URL: process.env.GOLD_E2E_DATABASE_URL || "",
      SMTP_HOST: process.env.GOLD_E2E_DATABASE_URL ? "127.0.0.1" : "",
      SMTP_PORT: "2526",
      SMTP_USER: "test",
      SMTP_PASSWORD: "test",
    },
  },
});
