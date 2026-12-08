import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("registers, signs out, and signs in again", async ({ page }) => {
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  expect(await page.context().cookies()).toEqual(
    expect.arrayContaining([expect.objectContaining({ name: "LC_SESSION", httpOnly: true })]),
  );

  await page.reload();
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);

  await page.getByLabel("Email").fill(email.toUpperCase());
  const alert = page.getByRole("main").getByRole("alert");
  const passwordField = page.getByLabel("Mật khẩu", { exact: true });
  await passwordField.fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(alert).toContainText("Email hoặc mật khẩu chưa đúng.");

  await passwordField.fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(alert).toContainText("Email này đã được đăng ký.");
});

test("fits the login and registration forms at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
  for (const provider of ["Google", "Facebook", "Apple"]) {
    await expect(page.getByRole("button", { name: provider })).toBeDisabled();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await expect(page.getByRole("heading", { name: "Tạo tài khoản" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
