import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("selects a lesson and opens only its published vocabulary as responsive flashcards", async ({ page }) => {
  await page.goto("/bai-hoc");
  await expect(page).toHaveURL("/login");

  await page.goto("/register");
  await page.getByLabel("Tên hiển thị").fill("Người học flashcard");
  await page.getByLabel("Email").fill(`lesson-${randomUUID()}@example.com`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("TiengTrung2026!");
  const login = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  const { accessToken } = await (await login).json();
  const headers = { Authorization: `Bearer ${accessToken}` };
  expect((await page.request.get("/api/lessons", { headers })).status()).toBe(409);
  await expect(page).toHaveURL("/");
  await page.goto("/bai-hoc");
  await expect(page).toHaveURL("/");

  await page.getByRole("radio", { name: "HSK1", exact: true }).check();
  await page.getByRole("button", { name: "Lưu và tiếp tục" }).click();
  await page.getByRole("link", { name: "Mở bài học" }).click();
  await expect(page).toHaveURL("/bai-hoc");
  await expect(page.getByRole("heading", { name: "Bài học" })).toBeVisible();
  await expect(page.getByText("Từ vựng HSK1")).toBeVisible();

  const deck = page.getByRole("region", { name: "Thẻ từ vựng" });
  const list = page.getByRole("list", { name: "Danh sách bài khóa" });
  const greetingLink = list.getByRole("link", { name: "Chào hỏi", exact: true });
  const greetingUrl = (await greetingLink.getAttribute("href"))!;
  await expect(list.getByRole("link", { name: "Thời gian" })).toHaveCount(0);
  await expect(deck).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await list.getByRole("link", { name: "Gia đình" }).click();
  await expect(page.getByRole("heading", { name: "Gia đình" })).toBeVisible();
  await expect(deck.getByRole("button", { name: "Lật thẻ" })).toHaveAccessibleDescription("妈妈");
  await expect(deck.getByText("Thẻ 1 / 1")).toBeVisible();
  await page.getByRole("link", { name: "Danh sách bài khóa" }).click();
  await list.getByRole("link", { name: "Ở trường" }).click();
  await expect(page.getByText("Bài khóa này chưa có từ vựng đã xuất bản")).toBeVisible();
  await page.getByRole("link", { name: "Danh sách bài khóa" }).click();
  await list.getByRole("link", { name: "Ôn tập chào hỏi" }).click();
  await expect(deck.getByText("Thẻ 1 / 1")).toBeVisible();
  await expect(deck.getByRole("button", { name: "Lật thẻ" })).toHaveAccessibleDescription("你好 你好，我叫小明。");
  await page.getByRole("link", { name: "Danh sách bài khóa" }).click();
  await greetingLink.click();
  await expect(page).toHaveURL(greetingUrl);
  await expect(page.getByRole("heading", { name: "Chào hỏi" })).toBeVisible();

  const flip = deck.getByRole("button", { name: "Lật thẻ" });
  const previous = deck.getByRole("button", { name: "Thẻ trước" });
  await expect(deck.getByText("Thẻ 1 / 2")).toBeVisible();
  await expect(flip).toHaveAccessibleDescription("你好 你好，我叫小明。");
  await expect(deck.getByText("你好，我叫小明。", { exact: true })).toBeVisible();
  await expect(deck.getByText("Xin chào, tôi tên là Tiểu Minh.", { exact: true })).toBeHidden();
  await expect(previous).toBeDisabled();
  await expect(flip).toHaveCSS("background-color", "rgb(255, 250, 248)");
  await expect(deck.getByText("xin chào", { exact: true })).toBeHidden();

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await flip.press("Enter");
  await expect(deck.getByText("nǐ hǎo", { exact: true })).toBeVisible();
  await expect(deck.getByText("xin chào", { exact: true })).toBeVisible();
  await expect(deck.getByText("Cụm từ", { exact: true })).toBeVisible();
  await expect(deck.getByText("Xin chào, tôi tên là Tiểu Minh.", { exact: true })).toBeVisible();
  await deck.getByRole("button", { name: "Xem chữ Hán" }).click();
  await expect(flip).toHaveAccessibleDescription("你好 你好，我叫小明。");

  await page.getByRole("switch", { name: "Chế độ tối" }).click();
  await expect(flip).toHaveCSS("background-color", "rgb(26, 26, 26)");
  await deck.getByRole("button", { name: "Thẻ tiếp" }).click();
  await expect(deck.getByText("Thẻ 2 / 2")).toBeVisible();
  await expect(flip).toHaveAccessibleDescription("谢谢");
  await expect(deck.getByText("谢谢你帮我。", { exact: true })).toBeHidden();
  await flip.click();
  await expect(deck.getByText("cảm ơn", { exact: true })).toBeVisible();
  await expect(deck.getByText("Cụm từ", { exact: true })).toBeHidden();
  await previous.click();
  await expect(flip).toHaveAccessibleDescription("你好 你好，我叫小明。");
  await deck.getByRole("button", { name: "Thẻ tiếp" }).click();
  await deck.getByRole("button", { name: "Học lại" }).click();
  await expect(flip).toHaveAccessibleDescription("你好 你好，我叫小明。");

  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);

  const levelUpdate = await page.request.post("/api/users/me/level", {
    headers,
    data: { levelId: 9 },
  });
  expect(levelUpdate.status()).toBe(204);
  expect((await page.request.get(`/api/lessons/${greetingUrl.split("/").at(-1)}/vocabulary`, { headers })).status()).toBe(404);
  await page.getByRole("link", { name: "Danh sách bài khóa" }).click();
  await expect(page.getByText("Từ vựng HSK9")).toBeVisible();
  await expect(page.getByText("Chưa có bài khóa cho trình độ này")).toBeVisible();
  await expect(deck).toBeHidden();
});
