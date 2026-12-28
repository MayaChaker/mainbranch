import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  // The first requests to a freshly started server are slow on a busy laptop.
  expect: { timeout: 10_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npx tsx e2e/server.ts",
    url: baseURL,
    timeout: 300_000,
    // Build without the real database, like CI: the home page skips its data
    // instead of waiting for Atlas. e2e/server.ts then starts the app on the
    // in-memory database with its own MONGODB_URI.
    env: { MONGODB_URI: "" },
  },
});
