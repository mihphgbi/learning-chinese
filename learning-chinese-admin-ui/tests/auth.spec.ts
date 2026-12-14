import { expect, test } from "@playwright/test";
import { adminTestUsername } from "../playwright.config";
import { signInAdmin } from "./sign-in";

test("signs in with a Bearer JWT and clears the browser session on logout", async ({ page, context }) => {
  await context.addCookies([{ name: "LC_SESSION", value: "learner-session", url: "http://127.0.0.1:3101" }]);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Đăng nhập quản trị" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByText("Nhập tên đăng nhập quản trị hợp lệ.")).toBeVisible();
  await page.getByLabel("Tên đăng nhập").fill(adminTestUsername.toUpperCase());
  const password = page.getByLabel("Mật khẩu");
  await password.fill("incorrect-password");
  await page.getByRole("button", { name: "Show", exact: true }).press("Enter");
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide", exact: true }).press("Enter");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("incorrect-password");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Tên đăng nhập hoặc mật khẩu không đúng.");

  const accessToken = await signInAdmin(page);
  await expect(page.getByRole("heading", { name: "Trang quản trị" })).toBeVisible();
  const adminCookies = await context.cookies();
  expect(adminCookies.some(({ name }) => ["LC_ADMIN_AUTH", "LC_ADMIN_CSRF", "JSESSIONID"].includes(name))).toBe(false);
  expect((await page.request.get("/api/admin/vocabulary", {
    headers: { Cookie: `LC_ADMIN_AUTH=${accessToken}` },
  })).status()).toBe(401);
  expect((await page.request.get("/api/admin/vocabulary", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })).status()).toBe(200);

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Tên đăng nhập")).toBeVisible();
  await signInAdmin(page);
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).some(({ name }) => name === "LC_ADMIN_AUTH")).toBe(false);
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

test("rejects an invalid Bearer token", async ({ request }) => {
  const headers = { Authorization: "Bearer invalid" };
  const profile = await request.get("/api/admin/auth/me", { headers });
  expect(profile.status()).toBe(401);
});
