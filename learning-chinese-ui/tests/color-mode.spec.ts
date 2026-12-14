import { expect, test } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`keeps the chosen color mode across navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL("/login");

    const toggle = page.getByRole("switch", { name: "Chế độ tối" });
    const shell = page.locator("[data-color-mode]");
    const header = page.getByRole("banner");
    const loginLink = page.getByRole("link", { name: "Đăng nhập" });
    const loginButton = page.getByRole("button", { name: "Đăng nhập" });
    await expect(page.getByRole("heading", { name: "Backend Spring Boot" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kiểm tra kết nối" })).toHaveCount(0);
    await expect(toggle).toBeInViewport();
    await expect(toggle).not.toBeChecked();
    await expect(shell).toHaveCSS("background-color", "rgb(242, 237, 234)");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(242, 237, 234)");
    await expect(loginButton).toHaveCSS("background-color", "rgb(35, 97, 126)");
    await expect(header).toHaveCSS("background-color", "rgb(255, 250, 248)");
    await expect(header).toHaveCSS("border-bottom-color", "rgb(214, 211, 186)");
    await expect(header).toHaveCSS("height", width < 640 ? "57px" : "61px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await toggle.press("Space");
    await expect(toggle).toBeChecked();
    await expect(shell).toHaveCSS("background-color", "rgb(17, 17, 17)");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 17, 17)");
    await expect(header).toHaveCSS("background-color", "rgb(26, 26, 26)");
    await expect(loginButton).toHaveCSS("color", "rgb(17, 17, 17)");
    await expect(loginButton).toHaveCSS("background-color", "rgb(148, 190, 187)");

    await page.getByRole("link", { name: "Đăng ký" }).click();
    await expect(page).toHaveURL("/register");
    await expect(toggle).toBeChecked();
    await loginLink.click();
    await expect(page).toHaveURL("/login");
    await expect(loginButton).toHaveCSS("background-color", "rgb(148, 190, 187)");
    await expect(loginButton).toHaveCSS("color", "rgb(17, 17, 17)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await page.reload();
    await expect(toggle).toBeChecked();
    await expect(shell).toHaveAttribute("data-color-mode", "dark");
    expect(await page.context().cookies()).toEqual([]);

    const email = page.getByRole("textbox", { name: "Email" });
    await email.fill("ban@example.com");
    await header.getByText("Chế độ tối", { exact: true }).click();
    await expect(toggle).not.toBeChecked();
    await expect(email).toHaveValue("ban@example.com");
    await expect(loginButton).toHaveCSS("background-color", "rgb(35, 97, 126)");
  });
}

test("uses the feedback palette for alerts in both color modes", async ({ page }) => {
  await page.route("**/api/users/login", (route) => route.fulfill({
    status: 401,
    json: { code: "INVALID_CREDENTIALS" },
  }));
  await page.goto("/login");
  await page.getByLabel("Email").fill("ban@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập" }).click();

  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveCSS("background-color", "rgb(253, 238, 233)");
  await expect(alert).toHaveCSS("border-top-color", "rgb(227, 101, 89)");

  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(alert).toHaveCSS("background-color", "rgb(60, 39, 37)");
  await expect(alert).toHaveCSS("border-top-color", "rgb(227, 101, 89)");
});
