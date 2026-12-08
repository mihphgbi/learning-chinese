import { expect, test } from "@playwright/test";

test("checks the backend when the connection button is clicked", async ({ page }) => {
  await page.goto("/");
  const connection = page.getByRole("region", { name: "Backend Spring Boot" });
  const status = connection.getByRole("status");

  await expect(status).toHaveText("Chưa kiểm tra");
  await connection.getByRole("button", { name: "Kiểm tra kết nối" }).click();
  await expect(status).toHaveText("Backend đang chạy");
});

test("the connection check works at a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");

  const connection = page.getByRole("region", { name: "Backend Spring Boot" });
  const button = connection.getByRole("button", { name: "Kiểm tra kết nối" });
  await expect(button).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(connection.getByRole("status")).toHaveText("Backend đang chạy");
});
