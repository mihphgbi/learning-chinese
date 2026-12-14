import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { LEARNER_SESSION_KEY } from "../src/constants/auth";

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
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription("Nhập email hợp lệ.");
  await expect(password).toHaveAccessibleDescription("Nhập mật khẩu.");

  await email.fill("ban@example.com");
  await submit.click();
  await expect(invalidEmail).toBeHidden();
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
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
  const showPassword = registration.getByRole("button", { name: "Hiện mật khẩu" });
  await expect(showPassword).toBeVisible();
  const initialPasswordBounds = await password.boundingBox();
  await email.pressSequentially("email-chua-hop-le");
  await expect(email).toHaveValue("email-chua-hop-le");
  await expect(invalidEmail).toBeHidden();
  expect(await password.boundingBox()).toEqual(initialPasswordBounds);

  await password.fill("ngan");
  await expect(shortPassword).toBeHidden();
  await expect(password).toHaveAttribute("type", "password");
  await showPassword.press("Enter");
  await expect(password).toHaveAttribute("type", "text");
  await registration.getByRole("button", { name: "Ẩn mật khẩu" }).press("Enter");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("ngan");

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

test("registers, signs in automatically, and goes directly to the home page", async ({ page }) => {
  test.setTimeout(60_000);
  const expectAfterAuth = expect.configure({ timeout: 15_000 });
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.goto("/");
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await expect(page).toHaveURL("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  const registration = page.waitForResponse((response) => response.url().endsWith("/api/users/register"));
  const loginRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/users/login")) loginRequests.push(request.url());
  });
  const visitedPaths: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) visitedPaths.push(new URL(frame.url()).pathname);
  });
  const loginAfterRegister = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  expect((await registration).status()).toBe(201);
  const signedIn = await loginAfterRegister;
  expect(signedIn.status()).toBe(200);
  const { accessToken, refreshToken, tokenType } = await signedIn.json();
  expect(tokenType).toBe("Bearer");
  expect(refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
  await expectAfterAuth(page).toHaveURL("/");
  expect(visitedPaths).not.toContain("/login");
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  expect(await page.context().cookies()).toEqual([]);
  const headers = { Authorization: `Bearer ${accessToken}` };
  expect((await page.request.get("/api/users/me", { headers })).status()).toBe(200);
  expect((await page.request.get("/api/users/me", { headers: { Cookie: `LC_SESSION=${accessToken}` } })).status()).toBe(401);
  await expect(page.getByRole("heading", { name: "Chọn trình độ hiện tại" })).toBeVisible();
  await page.getByRole("radio", { name: "HSK4", exact: true }).check();
  await page.getByRole("button", { name: "Lưu và tiếp tục" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  expect(await page.context().cookies()).toEqual([]);
  expect((await page.request.get("/api/users/me", { headers })).status()).toBe(200);
  expect((await page.request.post("/api/users/refresh", { data: { refreshToken } })).status()).toBe(401);

  await page.getByLabel("Email").fill(email.toUpperCase());
  const alert = page.getByRole("main").getByRole("alert");
  const passwordField = page.getByLabel("Mật khẩu", { exact: true });
  await passwordField.fill("sai-mat-khau");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expectAfterAuth(alert).toContainText("Email hoặc mật khẩu chưa đúng.");

  await passwordField.fill(password);
  const login = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  const signedInToken = (await (await login).json()).accessToken;
  await expectAfterAuth(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  await expect(page.getByText("HSK4", { exact: true })).toBeVisible();

  const refreshAfterReload = page.waitForResponse((response) => response.url().endsWith("/api/users/refresh"));
  await page.reload();
  expect((await refreshAfterReload).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Chào Minh Anh" })).toBeVisible();
  const otherTab = await page.context().newPage();
  await otherTab.goto("/");
  await expect(otherTab).toHaveURL("/login");
  await otherTab.close();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/users/me", { headers: { Authorization: `Bearer ${signedInToken}` } })).status()).toBe(200);
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await expect(page).toHaveURL("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  const registerAgain = page.getByRole("button", { name: "Tạo tài khoản" });
  const submitBeforeConflict = await registerAgain.boundingBox();
  const loginCountBeforeConflict = loginRequests.length;
  await registerAgain.click();
  await expectAfterAuth(alert).toHaveText("Email này đã được đăng ký.");
  await expect(page).toHaveURL("/register");
  expect(loginRequests).toHaveLength(loginCountBeforeConflict);
  expect(await registerAgain.boundingBox()).toEqual(submitBeforeConflict);
});

test("opens a learner route without refreshing when the page needs no API data", async ({ page }) => {
  await page.addInitScript((key) => {
    sessionStorage.setItem(key, JSON.stringify({ refreshToken: "saved-token" }));
  }, LEARNER_SESSION_KEY);
  const refreshRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/users/refresh")) refreshRequests.push(request.url());
  });

  await page.goto("/bai-hoc/invalid");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  expect(refreshRequests).toHaveLength(0);
});

test("refreshes an expired access token and retries the original mutation once", async ({ page }) => {
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.request.post("/api/users/register", { data: { displayName: "Minh Anh", email, password } });
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Chọn trình độ hiện tại" })).toBeVisible();

  const attempts: { authorization: string | undefined; body: string | null }[] = [];
  await page.route("**/api/users/me/level", async (route) => {
    attempts.push({ authorization: route.request().headers().authorization, body: route.request().postData() });
    if (attempts.length === 1) {
      await route.fulfill({ status: 401, json: { code: "ACCESS_TOKEN_EXPIRED" } });
    } else {
      await route.continue();
    }
  });
  const refreshRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/users/refresh")) refreshRequests.push(request.url());
  });
  await page.getByRole("radio", { name: "HSK4", exact: true }).check();
  await page.getByRole("button", { name: "Lưu và tiếp tục" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động học tập" })).toBeVisible();
  expect(refreshRequests).toHaveLength(1);
  expect(attempts).toHaveLength(2);
  expect(attempts[0].authorization).toMatch(/^Bearer /);
  expect(attempts[1].authorization).toMatch(/^Bearer /);
  expect(attempts[1].authorization).not.toBe(attempts[0].authorization);
  expect(attempts[1].body).toBe(attempts[0].body);
});

test("shows an alert and stays on registration when automatic login fails", async ({ page }) => {
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route("**/api/users/login", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText("Tài khoản đã được tạo nhưng đăng nhập chưa thành công.");
  await expect(page).toHaveURL("/register");
});

test("redirects when an expired access token cannot be refreshed", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/bai-hoc/1");
  await expect(page).toHaveURL("/login");

  await page.getByRole("link", { name: "Đăng ký" }).click();
  await page.getByLabel("Tên hiển thị").fill("Minh Anh");
  await page.getByLabel("Email").fill(`learner-${randomUUID()}@example.com`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("TiengTrung2026!");
  const login = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  const { refreshToken } = await (await login).json();
  await expect(page).toHaveURL("/");
  await page.getByRole("radio", { name: "HSK1", exact: true }).check();
  await page.getByRole("button", { name: "Lưu và tiếp tục" }).click();
  const lessons = page.getByRole("link", { name: "Mở bài học" });
  await expect(lessons).toBeVisible();

  expect((await page.request.post("/api/users/logout", { data: { refreshToken } })).status()).toBe(204);
  await page.route("**/api/lessons", (route) =>
    route.fulfill({ status: 401, json: { code: "ACCESS_TOKEN_EXPIRED" } }), { times: 1 });
  await lessons.click();
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
});

test("reflows the email login form across viewport sizes", async ({ page }) => {
  await page.goto("/login");

  const formRegion = page.getByRole("region", { name: "Đăng nhập" });
  const artwork = page.getByRole("figure").locator("img");
  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(formRegion.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
    await expect(formRegion.getByLabel("Email")).toBeInViewport();
    await expect(formRegion.getByRole("button", { name: "Đăng nhập", exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await expect(artwork).toBeVisible();
    await expect.poll(() => artwork.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    const imageBounds = (await artwork.boundingBox())!;
    const regionBounds = (await formRegion.boundingBox())!;
    if (width >= 1024) {
      expect(imageBounds.x).toBeCloseTo(regionBounds.x + regionBounds.width, 0);
      expect(imageBounds.height).toBeCloseTo(regionBounds.height, 0);
    } else {
      expect(imageBounds.width).toBe(width);
      expect(imageBounds.y + imageBounds.height).toBeCloseTo(regionBounds.y, 0);
    }
  }
});

test("shares the responsive account layout and dark mode across both pages", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/login");

  const accountNav = page.getByRole("navigation", { name: "Tài khoản" });
  await expect(accountNav.getByRole("link")).toHaveCount(1);
  await accountNav.getByRole("link", { name: "Đăng ký" }).click();
  await expect(page).toHaveURL("/register");
  await expect(accountNav.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute("href", "/login");

  const registration = page.getByRole("region", { name: "Tạo tài khoản" });
  await expect(registration).toHaveCSS("background-color", "rgb(255, 250, 248)");
  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(registration.getByLabel("Tên hiển thị")).toBeVisible();
    await expect(registration.getByRole("button", { name: "Tạo tài khoản" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(registration).toHaveCSS("background-color", "rgb(26, 26, 26)");

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await accountNav.getByRole("link", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL("/login");
  await expect(accountNav.getByRole("link", { name: "Đăng ký" })).toHaveAttribute("href", "/register");
  await expect(page.getByRole("region", { name: "Đăng nhập" })).toHaveCSS("background-color", "rgb(26, 26, 26)");
});

test("requires onboarding and reflows learning and practice in light and dark mode", async ({ page }) => {
  const displayName = "MinhAnh".repeat(12);
  const email = `learner-${randomUUID()}@example.com`;
  const password = "TiengTrung2026!";
  await page.goto("/luyen-tap/on-tu-vung");
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/users/levels")).status()).toBe(401);
  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill(displayName);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  const automaticLogin = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  expect((await automaticLogin).status()).toBe(200);
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  const login = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  const { accessToken } = await (await login).json();
  await expect(page).toHaveURL("/");

  await page.goto("/luyen-tap/trac-nghiem");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Chọn trình độ hiện tại" })).toBeVisible();

  const greeting = page.getByRole("region", { name: `Chào ${displayName}` });
  const save = page.getByRole("button", { name: "Lưu và tiếp tục" });
  const hsk9 = page.getByRole("radio", { name: "HSK9", exact: true });
  const studyNav = page.getByRole("navigation", { name: "Không gian học" });
  await expect(hsk9).toBeEnabled();
  await expect(page.getByRole("radio")).toHaveCount(9);
  await expect(save).toBeDisabled();
  await expect(greeting.locator("img")).toBeVisible();
  await expect(studyNav.getByRole("link", { name: "Trang chủ" })).toHaveAttribute("aria-current", "page");

  for (const width of [320, 360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  const invalid = await page.request.post("/api/users/me/level", {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { levelId: 99 },
  });
  expect(invalid.status()).toBe(400);

  await hsk9.check();
  await expect(save).toHaveCSS("background-color", "rgb(35, 97, 126)");
  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(save).toHaveCSS("background-color", "rgb(148, 190, 187)");
  await save.click();
  const learning = page.getByRole("region", { name: "Hoạt động học tập" });
  await expect(learning.getByRole("article")).toHaveCount(4);
  await expect(learning.getByRole("link", { name: "Mở bài học" })).toHaveAttribute("href", "/bai-hoc");
  await expect(learning.getByRole("button", { name: "Luyện khẩu ngữ: chưa mở" })).toBeDisabled();
  await expect(learning.getByRole("button", { name: "Kiểm tra lên level: chưa mở" })).toBeDisabled();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  const practiceProfileRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/users/me") practiceProfileRequests.push(request.url());
  });
  await learning.getByRole("link", { name: "Mở luyện tập" }).click();
  await expect(page).toHaveURL("/luyen-tap");
  await expect(studyNav.getByRole("link", { name: "Luyện tập" })).toHaveAttribute("aria-current", "page");
  const activities = page.getByRole("region", { name: "Dạng bài luyện tập" });
  await expect(activities.getByRole("article")).toHaveCount(6);
  const disabled = activities.getByRole("button", { name: /chưa mở/ });
  await expect(disabled).toHaveCount(4);
  for (const button of await disabled.all()) await expect(button).toBeDisabled();

  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await activities.getByRole("link", { name: "Mở trắc nghiệm" }).click();
  await expect(page).toHaveURL("/luyen-tap/trac-nghiem");
  await expect(studyNav.getByRole("link", { name: "Luyện tập" })).toHaveAttribute("aria-current", "location");
  await expect(page.getByRole("heading", { name: "Trắc nghiệm & Luyện tập tổng hợp" })).toBeVisible();
  await page.getByRole("navigation", { name: "Điều hướng" }).getByRole("link", { name: "Luyện tập" }).click();
  await expect(page).toHaveURL("/luyen-tap");

  await activities.getByRole("link", { name: "Mở ôn từ vựng" }).click();
  await expect(page).toHaveURL("/luyen-tap/on-tu-vung");
  await expect(page.getByRole("heading", { name: "Ôn từ vựng" })).toBeVisible();
  await expect(page.getByText(/Trình độ HSK9/)).toBeVisible();
  expect(practiceProfileRequests).toHaveLength(1);
});
