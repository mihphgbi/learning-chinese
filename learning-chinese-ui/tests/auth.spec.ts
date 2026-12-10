import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("only validates login fields when the form is submitted", async ({ page }) => {
  await page.goto("/login");

  const email = page.getByLabel("Email");
  const password = page.getByLabel("Mật khẩu", { exact: true });
  const submit = page.getByRole("button", { name: "Đăng nhập" });
  const invalidEmail = page.getByText("Nhập email hợp lệ.", { exact: true });
  const missingPassword = page.getByText("Nhập mật khẩu.", { exact: true });

  await email.fill("email-chua-hop-le");
  await password.focus();
  await expect(invalidEmail).toBeHidden();
  await expect(missingPassword).toBeHidden();

  await submit.click();
  await expect(invalidEmail).toBeVisible();
  await expect(missingPassword).toBeVisible();

  await email.fill("ban@example.com");
  await submit.click();
  await expect(invalidEmail).toBeHidden();
  await expect(missingPassword).toBeVisible();

  await password.fill("passwort");
  await page.getByRole("button", { name: "Hiện mật khẩu" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ẩn mật khẩu" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("passwort");
});

test("keeps registration stable while typing and fits short viewports", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/register");

  const registration = page.getByRole("region", { name: "Tạo tài khoản" });
  const displayName = registration.getByLabel("Tên hiển thị");
  const email = registration.getByLabel("Email");
  const password = registration.getByLabel("Mật khẩu", { exact: true });
  const submit = registration.getByRole("button", { name: "Tạo tài khoản" });
  const invalidEmail = registration.getByText("Nhập email hợp lệ.", { exact: true });
  const shortPassword = registration.getByText("Mật khẩu cần ít nhất 8 ký tự.", { exact: true });

  for (const [width, height] of [[320, 568], [360, 640], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await expect(submit).toBeInViewport();
    const bounds = (await registration.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  }

  await page.setViewportSize({ width: 320, height: 568 });
  await expect(registration.locator("form")).toHaveCSS("row-gap", "8px");
  await expect(registration.locator("form svg")).toHaveCount(0);
  const initialPasswordBounds = await password.boundingBox();
  await email.pressSequentially("email-chua-hop-le");
  await expect(email).toHaveValue("email-chua-hop-le");
  await expect(invalidEmail).toBeHidden();
  expect(await password.boundingBox()).toEqual(initialPasswordBounds);

  await password.fill("ngan");
  await expect(shortPassword).toBeHidden();
  await expect(password).toHaveAttribute("type", "password");

  const initialSubmitBounds = await submit.boundingBox();
  await submit.click();
  await expect(displayName).toBeFocused();
  await expect(invalidEmail).toBeVisible();
  await expect(shortPassword).toBeVisible();
  await expect(email).toHaveAccessibleDescription("Nhập email hợp lệ.");
  expect(await password.boundingBox()).toEqual(initialPasswordBounds);
  expect(await submit.boundingBox()).toEqual(initialSubmitBounds);
  await displayName.fill("Minh Anh");
  await email.fill("ban@example.com");
  await password.fill("TiengTrung2026!");
  await expect(registration.getByText("Nhập tên hiển thị.", { exact: true })).toBeHidden();
  await expect(invalidEmail).toBeHidden();
  await expect(shortPassword).toBeHidden();
  expect(await submit.boundingBox()).toEqual(initialSubmitBounds);
});

test("keeps registration inputs and the submit button reachable above the mobile keyboard", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  try {
    await page.goto("/register");
    const displayName = page.getByLabel("Tên hiển thị");
    const email = page.getByLabel("Email");
    const password = page.getByLabel("Mật khẩu", { exact: true });
    const submit = page.getByRole("button", { name: "Tạo tài khoản" });

    // A mobile keyboard can shrink the visual viewport while the layout viewport stays the same.
    async function resizeVisualViewport(height: number) {
      await page.evaluate((height) => {
        const viewport = window.visualViewport!;
        Object.defineProperty(viewport, "height", { configurable: true, value: height });
        viewport.dispatchEvent(new Event("resize"));
      }, height);
    }

    async function isAboveKeyboard(locator: typeof email) {
      return locator.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        const viewport = window.visualViewport!;
        return top >= viewport.offsetTop && bottom <= viewport.offsetTop + viewport.height;
      });
    }

    await password.tap();
    await password.fill("ngan");
    await resizeVisualViewport(260);
    await expect.poll(() => isAboveKeyboard(password)).toBe(true);
    await expect.poll(() => isAboveKeyboard(submit)).toBe(true);

    await submit.tap();
    await expect(page.getByText("Mật khẩu cần ít nhất 8 ký tự.")).toBeVisible();
    await expect(displayName).toBeFocused();
    await expect.poll(() => isAboveKeyboard(displayName)).toBe(true);
    await expect.poll(() => isAboveKeyboard(submit)).toBe(true);

    await email.tap();
    await email.fill("ban@example.com");
    await expect(email).toBeFocused();
    await expect.poll(() => isAboveKeyboard(email)).toBe(true);
    await expect.poll(() => isAboveKeyboard(submit)).toBe(true);

    await displayName.tap();
    await resizeVisualViewport(160);
    await expect.poll(() => isAboveKeyboard(displayName)).toBe(true);
    await expect.poll(() => isAboveKeyboard(submit)).toBe(false);
    await page.evaluate(() => window.scrollBy(0, 100));
    await expect.poll(() => isAboveKeyboard(submit)).toBe(true);

    await displayName.blur();
    await resizeVisualViewport(568);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBe(568);
  } finally {
    await page.close();
  }
});

test("registers, signs out, and signs in again", async ({ page }) => {
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.goto("/");
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await expect(page).toHaveURL("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  const session = (await page.context().cookies()).find(({ name }) => name === "LC_SESSION");
  expect(session).toEqual(expect.objectContaining({ httpOnly: true }));
  expect(session!.expires).toBeGreaterThan(Date.now() / 1000 + 365 * 24 * 60 * 60);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chọn trình độ hiện tại" })).toBeVisible();
  await page.getByRole("radio", { name: "HSK4", exact: true }).check();
  await page.getByRole("button", { name: "Lưu và tiếp tục" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.context().cookies()).some(({ name }) => name === "LC_SESSION")).toBe(false);
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);
  await page.context().addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/login");
  await page.context().clearCookies({ name: "LC_SESSION" });

  await page.getByLabel("Email").fill(email.toUpperCase());
  const alert = page.getByRole("main").getByRole("alert");
  const passwordField = page.getByLabel("Mật khẩu", { exact: true });
  await passwordField.fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(alert).toContainText("Email hoặc mật khẩu chưa đúng.");

  await passwordField.fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  await expect(page.getByText("HSK4", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  const registerAgain = page.getByRole("button", { name: "Tạo tài khoản" });
  const submitBeforeConflict = await registerAgain.boundingBox();
  await registerAgain.click();
  await expect(alert).toContainText("Email này đã được đăng ký.");
  expect(await registerAgain.boundingBox()).toEqual(submitBeforeConflict);
});

test("reflows the login form and keeps provider icons before their labels", async ({ page }) => {
  await page.goto("/login");

  const providerNames = ["Google", "Facebook", "Apple"];
  const backdrop = page.locator(".digital-backdrop");
  const card = page.getByRole("region", { name: "Đăng nhập" });
  const googleIcon = card.getByRole("button", { name: "Google" }).locator("svg");
  const facebookIcon = card.getByRole("button", { name: "Facebook" }).locator("svg");
  await expect(googleIcon.locator("path")).toHaveCount(4);
  expect(await googleIcon.locator("path").evaluateAll((paths) => paths.map((path) => getComputedStyle(path).fill)))
    .toEqual(["rgb(66, 133, 244)", "rgb(52, 168, 83)", "rgb(251, 188, 5)", "rgb(234, 67, 53)"]);
  await expect(facebookIcon.locator("circle")).toHaveCSS("fill", "rgb(8, 102, 255)");
  await expect(facebookIcon.locator("path")).toHaveCSS("fill", "rgb(255, 255, 255)");

  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(card.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
    await expect(card.getByText(/Các nút bị mờ cần được cấu hình/)).toHaveCount(0);
    await expect(backdrop).toHaveCSS("background-image", /^radial-gradient/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    if (width >= 768) {
      const bounds = (await card.boundingBox())!;
      expect(bounds.width).toBe(512);
      expect(bounds.x + bounds.width / 2).toBeCloseTo(width / 2, 0);
    }

    const buttons = providerNames.map((name) => page.getByRole("button", { name, exact: true }));
    for (const [index, button] of buttons.entries()) {
      await expect(button).toBeDisabled();
      const icon = button.locator("svg");
      await expect(icon).toBeVisible();
      const iconBounds = await icon.boundingBox();
      const labelBounds = await button.getByText(providerNames[index], { exact: true }).boundingBox();
      const buttonBounds = (await button.boundingBox())!;
      expect(iconBounds!.x + iconBounds!.width).toBeLessThan(labelBounds!.x);
      expect(iconBounds!.x).toBeGreaterThanOrEqual(buttonBounds.x);
      expect(labelBounds!.x + labelBounds!.width).toBeLessThanOrEqual(buttonBounds.x + buttonBounds.width);
      expect(buttonBounds.height).toBeGreaterThanOrEqual(width < 640 ? 40 : 36);
      expect(buttonBounds.height).toBeLessThanOrEqual(width < 640 ? 44 : 40);
    }

    const [first, second] = await Promise.all(buttons.slice(0, 2).map((button) => button.boundingBox()));
    expect(first!.y).toBe(second!.y);
    expect(first!.x).toBeLessThan(second!.x);
  }
});

test("shares the responsive account layout and dark mode across both pages", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/login");

  const accountNav = page.getByRole("navigation", { name: "Tài khoản" });
  await accountNav.getByRole("link", { name: "Đăng ký" }).click();
  await expect(accountNav.getByRole("link", { name: "Đăng ký" })).toHaveAttribute("aria-current", "page");

  const registration = page.getByRole("region", { name: "Tạo tài khoản" });
  const appleIcon = registration.getByRole("button", { name: "Apple" }).locator("svg");
  await expect(registration).toHaveCSS("background-color", "rgb(255, 250, 248)");
  await expect(appleIcon).toHaveCSS("fill", "rgb(0, 0, 0)");
  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(registration.getByLabel("Tên hiển thị")).toBeVisible();
    await expect(registration.getByRole("button", { name: "Google" }).locator("svg")).toBeVisible();
    await expect(registration.getByText(/Các nút bị mờ cần được cấu hình/)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  const backdrop = page.locator(".digital-backdrop");
  await expect(backdrop).toHaveCSS("background-color", "rgb(242, 237, 234)");

  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(registration).toHaveCSS("background-color", "rgb(26, 26, 26)");
  await expect(appleIcon).toHaveCSS("fill", "rgb(255, 255, 255)");
  await expect(backdrop).toHaveCSS("background-color", "rgb(17, 17, 17)");

  await page.setViewportSize({ width: 360, height: 740 });
  await expect(backdrop).toHaveCSS("background-image", /^radial-gradient/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await accountNav.getByRole("link", { name: "Đăng nhập" }).click();
  await expect(accountNav.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("region", { name: "Đăng nhập" })).toHaveCSS("background-color", "rgb(26, 26, 26)");
});

test("requires onboarding and reflows learning and practice in light and dark mode", async ({ page }) => {
  const displayName = "MinhAnh".repeat(12);
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.goto("/luyen-tap/on-tu-vung");
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/auth/levels")).status()).toBe(401);
  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill(displayName);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/luyen-tap");
  await expect(page).toHaveURL("/");

  const greeting = page.getByRole("region", { name: `Chào ${displayName}` });
  const save = page.getByRole("button", { name: "Lưu và tiếp tục" });
  const hsk9 = page.getByRole("radio", { name: "HSK9", exact: true });
  const scripts = Promise.withResolvers<void>();
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
    await scripts.promise;
    await route.continue();
  });
  try {
    await page.reload({ waitUntil: "commit" });
    await expect(hsk9).toBeDisabled();
  } finally {
    scripts.resolve();
    await page.unrouteAll({ behavior: "wait" });
  }

  await expect(hsk9).toBeEnabled();
  await expect(page.getByRole("radio")).toHaveCount(9);
  await expect(save).toBeDisabled();
  await expect(greeting).toHaveCSS("background-image", "none");
  await expect(greeting).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  const csrf = await (await page.request.get("/api/auth/csrf")).json();
  const invalid = await page.request.post("/api/auth/me/level", {
    headers: { [csrf.headerName]: csrf.token },
    data: { levelId: 99 },
  });
  expect(invalid.status()).toBe(400);

  await hsk9.check();
  await expect(save).toHaveCSS("background-color", "rgb(35, 97, 126)");
  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(save).toHaveCSS("background-color", "rgb(148, 190, 187)");
  await save.click();
  const learning = page.getByRole("region", { name: "Hoạt động học tập" });
  await expect(learning.getByRole("article")).toHaveCount(3);
  await expect(learning.getByRole("button", { name: "Bài học: chưa mở" })).toBeDisabled();
  await expect(learning.getByRole("button", { name: "Luyện khẩu ngữ: chưa mở" })).toBeDisabled();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await learning.getByRole("link", { name: "Mở luyện tập" }).click();
  await expect(page).toHaveURL("/luyen-tap");
  const activities = page.getByRole("region", { name: "Dạng bài luyện tập" });
  await expect(activities.getByRole("article")).toHaveCount(6);
  const disabled = activities.getByRole("button", { name: /chưa mở/ });
  await expect(disabled).toHaveCount(5);
  for (const button of await disabled.all()) await expect(button).toBeDisabled();

  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await activities.getByRole("link", { name: "Mở ôn từ vựng" }).click();
  await expect(page).toHaveURL("/luyen-tap/on-tu-vung");
  await expect(page.getByRole("heading", { name: "Ôn từ vựng" })).toBeVisible();
  await expect(page.getByText(/Trình độ HSK9/)).toBeVisible();
});
