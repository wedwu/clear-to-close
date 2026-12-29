import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  // Uses the Chrome already on the machine, so there is no browser download.
  use: { baseURL: "http://localhost:5191", channel: "chrome", trace: "retain-on-failure" },
  webServer: { command: "npm run preview", url: "http://localhost:5191", reuseExistingServer: false },
});
