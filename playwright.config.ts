import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 100000,
  use: {
    baseURL: "http://127.0.0.1:5174",
    contextOptions: { reducedMotion: "reduce" },
    viewport: { width: 1440, height: 1000 },
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROMIUM_PATH },
      },
    },
    { name: "webkit", use: { browserName: "webkit" }, grep: /smoke/ },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:5174",
    reuseExistingServer: false,
  },
});
