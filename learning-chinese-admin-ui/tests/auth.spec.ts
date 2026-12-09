import { expect, test } from "@playwright/test";
import { adminTestEmail, adminTestPassword } from "../playwright.config";

test("requires an admin session, signs in and signs out", async ({ page, context }) => {
  await context.addCookies([{ name: "LC_SESSION", value: "learner-session", url: "http://127.0.0.1:3101" }]);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Đăng nhập quản trị" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByText("Nhập email quản trị.")).toBeVisible();
  await page.getByLabel("Email").fill(adminTestEmail.toUpperCase());
  await page.getByLabel("Mật khẩu").fill("incorrect-password");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Email hoặc mật khẩu không đúng.");

  const anonymousSession = (await context.cookies()).find((cookie) => cookie.name === "LC_ADMIN_SESSION");
  expect(anonymousSession).toBeDefined();

  await page.getByLabel("Mật khẩu").fill(adminTestPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Trang quản trị" })).toBeVisible();
  await expect(page.getByText(adminTestEmail)).toBeVisible();
  const adminSession = (await context.cookies()).find((cookie) => cookie.name === "LC_ADMIN_SESSION");
  expect(adminSession).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  expect(adminSession?.value).not.toBe(anonymousSession?.value);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Trang quản trị" })).toBeVisible();
  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).find((cookie) => cookie.name === "LC_SESSION")?.value).toBe("learner-session");
});

test("keeps dark mode and fits the viewport", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(page.locator('[data-color-mode="dark"]')).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Chế độ tối" })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
});

test("rejects login without a CSRF token", async ({ request }) => {
  const response = await request.post("/api/admin/auth/login", {
    form: { email: adminTestEmail, password: adminTestPassword },
  });
  expect(response.status()).toBe(403);
});
