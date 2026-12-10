import { expect, test } from "@playwright/test";
import { adminTestPassword, adminTestUsername } from "../playwright.config";

test("lists imported words and saves an edited or cleared level", async ({ page }, testInfo) => {
  const word = testInfo.project.name === "mobile" ? "手机词条" : "桌面词条";
  await page.goto("/tu-vung");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Tên đăng nhập").fill(adminTestUsername);
  await page.getByLabel("Mật khẩu").fill(adminTestPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("link", { name: "Danh sách từ vựng" })).toBeVisible();

  const csrf = await page.request.get("/api/admin/auth/csrf");
  const { headerName, token } = await csrf.json();
  const headers = { [headerName]: token };
  const file = {
    name: "danh-sach-tu-vung.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`hanzi,pinyin,meaning_vi,level,part_of_speech\n${word},cítiáo,mục từ,,Danh từ\n`),
  };
  const preview = await page.request.post("/api/admin/vocabulary/preview", { headers, multipart: { file } });
  expect(preview.ok()).toBeTruthy();
  const { importId } = await preview.json();
  const imported = await page.request.post("/api/admin/vocabulary/import", { headers, multipart: { file, importId } });
  expect(imported.ok()).toBeTruthy();

  await page.getByRole("link", { name: "Danh sách từ vựng" }).click();
  const table = page.getByRole("table", { name: "Danh sách từ vựng" });
  const row = table.getByRole("row").filter({ has: page.getByRole("cell", { name: word, exact: true }) });
  await expect(row.getByRole("cell", { name: "Chưa xếp cấp" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));

  await row.getByRole("button", { name: `Sửa ${word}` }).click();
  const editor = page.getByRole("dialog", { name: "Sửa từ vựng" });
  await editor.getByLabel("Từ loại").fill("Động từ");
  await editor.getByRole("combobox", { name: "Cấp độ" }).click();
  await page.getByRole("option", { name: "HSK2", exact: true }).click();
  await editor.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(row.getByRole("cell", { name: "HSK2" })).toBeVisible();
  await expect(row.getByRole("cell", { name: "Động từ" })).toBeVisible();

  await row.getByRole("button", { name: `Sửa ${word}` }).click();
  await editor.getByRole("combobox", { name: "Cấp độ" }).click();
  await page.getByRole("option", { name: "Chưa xếp cấp", exact: true }).click();
  await editor.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(row.getByRole("cell", { name: "Chưa xếp cấp" })).toBeVisible();
  await page.reload();
  await expect(row.getByRole("cell", { name: "Chưa xếp cấp" })).toBeVisible();
  await expect(row.getByRole("cell", { name: "Động từ" })).toBeVisible();
});

test("requires admin authorization before listing or updating vocabulary", async ({ request }) => {
  expect((await request.get("/api/admin/vocabulary")).status()).toBe(401);
  const endpoint = "/api/admin/vocabulary/1/classification";
  const data = { partOfSpeech: null, levelId: null };
  expect((await request.put(endpoint, { data })).status()).toBe(403);

  const csrf = await request.get("/api/admin/auth/csrf");
  const { headerName, token } = await csrf.json();
  expect((await request.put(endpoint, { headers: { [headerName]: token }, data })).status()).toBe(401);
});
