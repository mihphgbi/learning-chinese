import { expect, test } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`keeps the chosen color mode across navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page).toHaveURL("/login");

    const toggle = page.getByRole("switch", { name: "Chế độ tối" });
    const shell = page.locator("[data-color-mode]");
    const header = page.getByRole("banner");
    const loginLink = page.getByRole("link", { name: "Đăng nhập" });
    await expect(page.getByRole("heading", { name: "Backend Spring Boot" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kiểm tra kết nối" })).toHaveCount(0);
    await expect(toggle).toBeInViewport();
    await expect(toggle).not.toBeChecked();
    await expect(shell).toHaveCSS("background-color", "rgb(242, 237, 234)");
    await expect(header).toHaveCSS("background-color", "rgb(255, 250, 248)");
    await expect(header).toHaveCSS("border-bottom-color", "rgb(214, 211, 186)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await toggle.press("Space");
    await expect(toggle).toBeChecked();
    await expect(shell).toHaveCSS("background-color", "rgb(17, 17, 17)");
    await expect(header).toHaveCSS("background-color", "rgb(26, 26, 26)");
    await expect(loginLink).toHaveCSS("color", "rgb(17, 17, 17)");

    await page.getByRole("link", { name: "Đăng ký" }).click();
    await expect(page).toHaveURL("/register");
    await expect(toggle).toBeChecked();
    await loginLink.click();
    await expect(page).toHaveURL("/login");
    const loginButton = page.getByRole("button", { name: "Đăng nhập" });
    await expect(loginButton).toHaveCSS("background-color", "rgb(148, 190, 187)");
    await expect(loginButton).toHaveCSS("color", "rgb(17, 17, 17)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const response = await page.reload();
    expect(await response?.text()).toContain('data-color-mode="dark"');
    await expect(toggle).toBeChecked();

    const email = page.getByRole("textbox", { name: "Email" });
    await email.fill("ban@example.com");
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await expect(email).toHaveValue("ban@example.com");
    await expect(loginButton).toHaveCSS("background-color", "rgb(35, 97, 126)");
  });
}

test("uses the feedback palette for alerts in both color modes", async ({ page }) => {
  await page.goto("/login?error=oauth");

  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveCSS("background-color", "rgb(253, 238, 233)");
  await expect(alert).toHaveCSS("border-top-color", "rgb(227, 101, 89)");

  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(alert).toHaveCSS("background-color", "rgb(60, 39, 37)");
  await expect(alert).toHaveCSS("border-top-color", "rgb(227, 101, 89)");
});
