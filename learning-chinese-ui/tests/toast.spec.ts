import { expect, test } from "@playwright/test";
import { LEARNER_SESSION_KEY } from "../src/constants/auth";

test("shows, dismisses and expires learner action toasts in both color modes", async ({ page }) => {
  test.setTimeout(60_000);
  const tokens = { accessToken: "test-access", refreshToken: "test-refresh", profile: { id: "test-learner" } };
  const level = { id: 1, code: "HSK1" };
  let saveAttempts = 0;
  let saved = false;

  await page.addInitScript(({ key, value }) => sessionStorage.setItem(key, value), {
    key: LEARNER_SESSION_KEY,
    value: JSON.stringify({ refreshToken: tokens.refreshToken }),
  });
  await page.route("**/api/users/refresh", (route) => route.fulfill({ json: tokens }));
  await page.route("**/api/users/me", (route) => route.fulfill({
    json: { id: "test-learner", displayName: "Minh Anh", level: saved ? level : null },
  }));
  await page.route("**/api/users/levels", (route) => route.fulfill({ json: [level] }));
  await page.route("**/api/users/me/level", async (route) => {
    if (++saveAttempts === 1) {
      await route.fulfill({ status: 503 });
      return;
    }
    saved = true;
    await route.fulfill({ status: 204 });
  });
  await page.route("**/api/users/logout", (route) => route.fulfill({ status: 503 }));

  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await page.getByRole("radio", { name: "HSK1" }).check();
  const save = page.getByRole("button", { name: "Lưu và tiếp tục" });
  await save.click();

  const failure = page.getByRole("alert").filter({ hasText: "Chưa lưu được trình độ." });
  await expect(failure).toBeInViewport({ ratio: 1 });
  await expect(failure).toHaveCSS("background-color", "rgb(229, 233, 235)");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(failure).toBeInViewport({ ratio: 1 });
  await expect(failure).toHaveCSS("background-color", "rgb(44, 44, 44)");
  await failure.getByRole("button", { name: "Đóng thông báo" }).press("Enter");
  await expect(failure).toBeHidden();

  await page.clock.install();
  await save.click();
  const success = page.getByRole("status").filter({ hasText: "Đã lưu trình độ." });
  await expect(success).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  await page.clock.runFor(5_500);
  await expect(success).toBeHidden();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Chưa đăng xuất được. Vui lòng thử lại." })).toBeVisible();
  await expect(page).toHaveURL("/");
});
