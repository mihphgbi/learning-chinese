import { expect, test } from "@playwright/test";
import { signInAdmin } from "./sign-in";

test("creates lessons and classifies imported vocabulary with its example", async ({ page }, testInfo) => {
  const word = testInfo.project.name === "mobile" ? "手机词条" : "桌面词条";
  const lesson = testInfo.project.name === "mobile" ? "Từ vựng di động" : "Từ vựng máy tính";
  await page.goto("/tu-vung");
  await expect(page).toHaveURL(/\/login$/);
  const headers = { Authorization: `Bearer ${await signInAdmin(page)}` };
  const file = {
    name: "danh-sach-tu-vung.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `hanzi,pinyin,meaning_vi,level,part_of_speech,example_zh,example_vi\n${word},cítiáo,mục từ,,Danh từ,这是${word}。,Đây là mục từ.\n`,
    ),
  };
  const preview = await page.request.post("/api/admin/vocabulary/preview", { headers, multipart: { file } });
  expect(preview.ok()).toBeTruthy();
  const { importId } = await preview.json();
  const imported = await page.request.post("/api/admin/vocabulary/import", { headers, multipart: { file, importId } });
  expect(imported.ok()).toBeTruthy();

  await page.getByRole("link", { name: "Danh sách từ vựng" }).click();
  await page.getByRole("button", { name: "Tạo bài khóa" }).click();
  const creator = page.getByRole("dialog", { name: "Tạo bài khóa" });
  await creator.getByRole("combobox", { name: "Cấp độ" }).click();
  await page.getByRole("option", { name: "HSK2", exact: true }).click();
  await creator.getByLabel("Tên bài khóa").fill(lesson);
  await creator.getByRole("button", { name: "Tạo bài khóa" }).click();
  await expect(page.getByText("Đã tạo bài khóa.")).toBeVisible();

  const table = page.getByRole("table", { name: "Danh sách từ vựng" });
  const row = table.getByRole("row").filter({ has: page.getByRole("cell", { name: word, exact: true }) });
  await expect(row.getByRole("cell", { name: "Chưa xếp cấp" })).toBeVisible();
  await expect(row.getByRole("cell", { name: "Chưa xếp bài" })).toBeVisible();
  await expect(row.getByRole("cell").filter({ hasText: `这是${word}。` })).toContainText("Đây là mục từ.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));

  await row.getByRole("button", { name: `Sửa ${word}` }).click();
  const editor = page.getByRole("dialog", { name: "Sửa từ vựng" });
  await expect(editor.getByLabel("Câu ví dụ tiếng Trung")).toHaveValue(`这是${word}。`);
  await expect(editor.getByLabel("Bản dịch tiếng Việt")).toHaveValue("Đây là mục từ.");
  await editor.getByLabel("Câu ví dụ tiếng Trung").clear();
  await editor.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(editor.getByRole("alert")).toContainText("Hãy nhập câu ví dụ tiếng Trung.");
  await editor.getByLabel("Câu ví dụ tiếng Trung").fill(`请读${word}。`);
  await editor.getByLabel("Bản dịch tiếng Việt").fill("Hãy đọc mục từ này.");
  await editor.getByLabel("Từ loại").fill("Động từ");
  await editor.getByRole("combobox", { name: "Cấp độ" }).click();
  await page.getByRole("option", { name: "HSK2", exact: true }).click();
  await editor.getByRole("combobox", { name: "Bài khóa" }).click();
  await page.getByRole("option", { name: lesson, exact: true }).click();
  await editor.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(row.getByRole("cell", { name: "HSK2" })).toBeVisible();
  await expect(row.getByRole("cell", { name: lesson })).toBeVisible();
  await expect(row.getByRole("cell", { name: "Động từ" })).toBeVisible();
  await expect(row.getByRole("cell").filter({ hasText: `请读${word}。` })).toContainText("Hãy đọc mục từ này.");

  await row.getByRole("button", { name: `Sửa ${word}` }).click();
  await editor.getByRole("combobox", { name: "Cấp độ" }).click();
  await page.getByRole("option", { name: "Chưa xếp cấp", exact: true }).click();
  await editor.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(row.getByRole("cell", { name: "Chưa xếp cấp" })).toBeVisible();
  await expect(row.getByRole("cell", { name: "Chưa xếp bài" })).toBeVisible();
  await page.getByRole("link", { name: "Nhập từ vựng CSV" }).click();
  await page.getByRole("link", { name: "Danh sách từ vựng" }).click();
  await expect(row.getByRole("cell", { name: "Động từ" })).toBeVisible();
  await expect(row.getByRole("cell").filter({ hasText: `请读${word}。` })).toContainText("Hãy đọc mục từ này.");
});

test("requires admin authorization before listing or updating vocabulary", async ({ request }) => {
  expect((await request.get("/api/admin/vocabulary")).status()).toBe(401);
  const data = { partOfSpeech: null, levelId: null };
  for (const endpoint of ["/api/admin/vocabulary/1/classification", "/api/admin/vocabulary/1"]) {
    expect((await request.put(endpoint, { data })).status()).toBe(401);
  }
  const form = { levelId: "1", title: "Chào hỏi" };
  expect((await request.post("/api/admin/vocabulary/lessons", { form })).status()).toBe(401);
});
