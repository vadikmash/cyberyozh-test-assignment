import { defineConfig, devices } from "@playwright/test";

const appPort = 4187;

export default defineConfig({
  testDir: "./tests/e2e",
  // The Next process points at one fixture port. Each test owns that port in turn.
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${appPort}`,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${appPort}`,
    // Probe the TCP listener without rendering a page before the API fixture starts.
    port: appPort,
    env: { JSONPLACEHOLDER_BASE_URL: "http://127.0.0.1:4188" },
    reuseExistingServer: false,
  },
});
