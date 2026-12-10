import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const host = "127.0.0.1";
const backendPort = 8181;
const frontendPort = 3101;
export const backendUrl = `http://${host}:${backendPort}`;
const frontendUrl = `http://${host}:${frontendPort}`;
const gradle = process.platform === "win32" ? ".\\gradlew.bat" : "sh ./gradlew";

export const adminTestUsername = "test-admin";
export const adminTestPassword = "admin-test-password";
export const adminTestSetupToken = "playwright-admin-setup-token-for-tests-only";
const setupTest = /admin-setup\.spec\.ts/;

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: frontendUrl },
  projects: [
    { name: "setup", testMatch: setupTest },
    { name: "desktop", testIgnore: setupTest, dependencies: ["setup"], use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testIgnore: setupTest, dependencies: ["setup"], use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: [
    {
      command: `${gradle} --no-daemon --console=plain bootTestRun`,
      cwd: resolve("..", "learning-chinese-admin-backend"),
      env: {
        SPRING_PROFILES_ACTIVE: "test",
        SERVER_ADDRESS: host,
        SERVER_PORT: String(backendPort),
        ADMIN_SETUP_TOKEN: adminTestSetupToken,
      },
      url: `${backendUrl}/actuator/health`,
      stdout: "pipe",
      timeout: 120_000,
    },
    {
      command: `npm run build && next start --hostname ${host} --port ${frontendPort}`,
      env: { ADMIN_BACKEND_URL: backendUrl, NEXT_TELEMETRY_DISABLED: "1" },
      url: `${frontendUrl}/login`,
      stdout: "pipe",
      timeout: 120_000,
    },
  ],
});
