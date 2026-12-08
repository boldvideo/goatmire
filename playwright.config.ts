import { defineConfig, devices } from "@playwright/test";

const env = {
  BOLD_API_KEY: "voice-browser-test",
  NEXT_PUBLIC_BOLD_API_KEY: "voice-browser-test",
  BACKEND_URL: "http://127.0.0.1:4311/api/v1/",
  AUTH_ENABLED: "false",
  NEXT_PUBLIC_VIDEO_PATH_STYLE: "v",
};
// The search proxy requires a token of at least 20 characters, even in fixtures.
env.BOLD_API_KEY = env.BOLD_API_KEY.padEnd(24, "x");
env.NEXT_PUBLIC_BOLD_API_KEY = "unused-public-fixture-token";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  // A shared CI runner now and then stalls a new tab past the expect timeout.
  // Retried tests are reported as flaky, so they stay visible.
  retries: process.env.CI ? 2 : 0,
  // Pending fixtures stream for 2.5s, and the new tab hydrates before forwarding its event.
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://localhost:4310", trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "bun tests/fixtures/voice-api.ts", port: 4311, env: { EXPECTED_API_KEY: env.BOLD_API_KEY }, reuseExistingServer: false },
    { command: "bun run build --webpack && bun run start --port 4310", url: "http://localhost:4310/v/voice-demo", env, timeout: 120_000, reuseExistingServer: false },
  ],
});
