import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const backendPort = Number(process.env.PLAYWRIGHT_BACKEND_PORT || 8180);
const frontendPort = Number(process.env.PLAYWRIGHT_FRONTEND_PORT || 3100);
const backendUrl = `http://127.0.0.1:${backendPort}`;
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const gradle = process.platform === "win32" ? ".\\gradlew.bat" : "sh ./gradlew";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: frontendUrl },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `${gradle} --no-daemon --console=plain bootTestRun`,
      cwd: resolve("..", "learning-chinese-backend"),
      env: {
        SPRING_PROFILES_ACTIVE: "test",
        APP_ORIGIN: frontendUrl,
        SERVER_ADDRESS: "127.0.0.1",
        SERVER_PORT: String(backendPort),
        GOOGLE_CLIENT_ID: "",
        GOOGLE_CLIENT_SECRET: "",
        FACEBOOK_CLIENT_ID: "",
        FACEBOOK_CLIENT_SECRET: "",
        APPLE_CLIENT_ID: "",
        APPLE_CLIENT_SECRET: "",
      },
      url: `${backendUrl}/actuator/health`,
      stdout: "pipe",
      timeout: 120_000,
    },
    {
      command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${frontendPort}`,
      env: { BACKEND_URL: backendUrl, NEXT_TELEMETRY_DISABLED: "1" },
      url: frontendUrl,
      stdout: "pipe",
      timeout: 120_000,
    },
  ],
});
