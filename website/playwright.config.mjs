import { defineConfig } from "@playwright/test";

// Never test an older preview or development server left running on port 3000.
const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  workers: 1,
  use: { baseURL, reducedMotion: "reduce", screenshot: "only-on-failure" },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "assets", testMatch: "**/assets.check.mjs" },
    {
      name: "desktop",
      use: {
        browserName: "chromium",
        channel: process.platform === "win32" ? "msedge" : undefined,
        launchOptions: { args: ["--enable-unsafe-swiftshader"] },
        viewport: { width: 1366, height: 850 },
      },
    },
    {
      name: "phone",
      use: {
        browserName: "webkit",
        isMobile: true,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
      },
    },
  ],
});
