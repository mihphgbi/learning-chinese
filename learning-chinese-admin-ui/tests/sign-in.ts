import { expect, type Page } from "@playwright/test";
import { adminTestPassword, adminTestUsername } from "../playwright.config";

export async function signInAdmin(page: Page) {
  await page.getByLabel("Tên đăng nhập").fill(adminTestUsername);
  await page.getByLabel("Mật khẩu").fill(adminTestPassword);
  const login = page.waitForResponse((response) =>
    response.url().endsWith("/api/admin/auth/login") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  const response = await login;
  expect(response.ok()).toBe(true);
  const body: { accessToken: string; tokenType: string; expiresIn: number } = await response.json();
  expect(body.tokenType).toBe("Bearer");
  expect(body.expiresIn).toBe(1800);
  await expect(page.getByText(adminTestUsername, { exact: true })).toBeVisible({ timeout: 15_000 });
  return body.accessToken;
}
