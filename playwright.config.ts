import { defineConfig, devices } from "@playwright/test";

if (
  process.env.APP_ENV !== "testing" ||
  !/^storage\/testing\/lottery_tj_test_ui_\d+\.sqlite$/.test(process.env.DB_DATABASE || "")
) {
  throw new Error(
    "Use npm run test:ui so browser tests run against an isolated database.",
  );
}

export default defineConfig({
  testDir: "./tests/ui",
  fullyParallel: false,
  workers: 1,
  use: { channel: "chromium", trace: "retain-on-failure" },
  projects: [
    {
      name: "mobile-build",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: "chromium",
        baseURL: "http://127.0.0.1:8010",
      },
    },
    {
      name: "desktop-build",
      use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:8010" },
    },
    {
      name: "mobile-dev",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: "chromium",
        baseURL: "http://127.0.0.1:5174",
      },
    },
  ],
  webServer: [
    {
      command: "php -S 127.0.0.1:8010 -t public public/router.php",
      url: "http://127.0.0.1:8010/api/health",
      env: { APP_URL: "", APP_ENV: "testing", APP_DEBUG: "false" },
    },
    {
      command: "npm run dev:react -- --port 5174",
      url: "http://127.0.0.1:5174",
      env: { API_PROXY_TARGET: "http://127.0.0.1:8010" },
    },
  ],
});
