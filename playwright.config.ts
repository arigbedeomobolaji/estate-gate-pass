import { defineConfig, devices } from "@playwright/test";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.test" });

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 30_000,

  reporter: [
    ["list"],
    ["html", { outputFolder: "e2e-report", open: "never" }],
    [
      "./e2e/reporter/checklist-reporter.ts",
      { outputFile: "dev/e2e-results.json" },
    ],
  ],

  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3002",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
  },

  projects: [
    // Auth setup runs first  saves login sessions to disk
    { name: "setup", testMatch: /setup\/.*\.setup\.ts/ },

    // All spec files run after setup, reusing saved sessions
    {
      name: "e2e",
      testMatch: /.*\.spec\.ts/,
      dependencies: ["setup"],
    },
  ],

  globalSetup: path.resolve("./e2e/setup/global-setup.ts"),
});
