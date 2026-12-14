import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { LEARNER_SESSION_KEY } from "../src/constants/auth";

test("starts a practice session and displays the result of a submitted answer", async ({ page, request }) => {
  const credentials = { email: `practice-${randomUUID()}@example.com`, password: "TiengTrung2026!" };
  await expect(await request.post("/api/users/register", {
    data: { ...credentials, displayName: "Người học luyện tập" },
  })).toBeOK();
  const login = await request.post("/api/users/login", { data: credentials });
  await expect(login).toBeOK();
  const { accessToken, refreshToken } = await login.json();
  await expect(await request.post("/api/users/me/level", {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { levelId: 1 },
  })).toBeOK();
  await page.addInitScript(({ key, refreshToken }) => sessionStorage.setItem(key, JSON.stringify({ refreshToken })),
    { key: LEARNER_SESSION_KEY, refreshToken });

  await page.goto("/luyen-tap/trac-nghiem", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Bắt đầu luyện tập" }).click();
  const placeholder = "Nhập chữ Hán còn thiếu...";
  const question = page.getByRole("article").filter({ has: page.getByPlaceholder(placeholder) }).first();
  await question.getByPlaceholder(placeholder).fill("你好");
  await question.getByRole("button", { name: "Kiểm tra đáp án" }).click();

  await expect(question.getByRole("alert")).toContainText("Chính xác!");
  await expect(page.getByText(/Đã hoàn thành 1 \/ \d+ câu/)).toBeVisible();
});
