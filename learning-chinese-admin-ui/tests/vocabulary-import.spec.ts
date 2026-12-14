import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { signInAdmin } from "./sign-in";

test("downloads the CSV template and imports vocabulary into a lesson in the correct level", async ({ page }, testInfo) => {
  const lesson = `Chào hỏi CSV ${testInfo.project.name}`;
  await page.goto("/tu-vung/nhap-csv");
  await expect(page).toHaveURL(/\/login$/);
  const accessToken = await signInAdmin(page);
  const created = await page.request.post("/api/admin/vocabulary/lessons", {
    headers: { Authorization: `Bearer ${accessToken}` },
    form: { levelId: "1", title: lesson },
  });
  expect(created.status()).toBe(201);
  await page.getByRole("link", { name: "Nhập từ vựng CSV" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Tải CSV mẫu" }).click(),
  ]);
  expect((await readFile(await download.path(), "utf8")).split(/\r?\n/)[0]).toContain(",level,lesson,");

  const fileInput = page.locator('input[type="file"]');
  const table = page.getByRole("table");
  await fileInput.setInputFiles({
    name: "tu-vung-loi.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`hanzi,pinyin,meaning_vi,level,lesson,example_zh,example_vi\n朋友,péng you,bạn bè,HSK2,${lesson},,Đây là bạn tôi.\n`),
  });
  await expect(table.getByRole("columnheader", { name: "Chữ Hán" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Bài khóa" })).toBeVisible();
  await expect(table.getByRole("row").filter({ hasText: "朋友" })).toContainText("Không tìm thấy bài khóa trong HSK2.");
  await expect(table.getByRole("row").filter({ hasText: "朋友" })).toContainText("Hãy nhập câu ví dụ tiếng Trung.");
  await expect(page.getByRole("button", { name: "Nhập 1 từ vựng" })).toBeDisabled();

  await fileInput.setInputFiles({
    name: "tu-vung.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "\uFEFFhanzi,pinyin,meaning_vi,part_of_speech,level,lesson,status,example_zh,example_vi\r\n"
      + `朋友,péng you,"bạn bè, bạn hữu",Danh từ,HSK1,${lesson},DRAFT,他是我的朋友。,"Đây là bạn tôi, tên là Minh."\r\n`,
    ),
  });
  await expect(table.getByRole("cell", { name: "bạn bè, bạn hữu", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "Danh từ", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "HSK1", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: lesson, exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "PUBLISHED", exact: true })).toBeVisible();
  const example = table.getByRole("cell").filter({ hasText: "他是我的朋友。" });
  await expect(example).toContainText("Đây là bạn tôi, tên là Minh.");
  await expect(page.getByText("Đã nhập 1 từ vựng.")).toHaveCount(0);
  const viewport = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, width: window.innerWidth }));
  expect(viewport.content).toBe(viewport.width);

  const confirm = page.getByRole("button", { name: "Nhập 1 từ vựng" });
  await confirm.click();
  await expect(page.getByText("Đã nhập 1 từ vựng.")).toBeVisible();
  await expect(confirm).toBeDisabled();
  await page.getByRole("link", { name: "Danh sách từ vựng" }).click();
  const assigned = page.getByRole("row").filter({ has: page.getByRole("cell", { name: lesson, exact: true }) });
  await expect(assigned.getByRole("cell", { name: "朋友", exact: true })).toBeVisible();
});

test("protects preview and import from unauthenticated requests", async ({ request }) => {
  const file = { name: "tu-vung.csv", mimeType: "text/csv", buffer: Buffer.from("hanzi,pinyin,meaning_vi,level\n") };

  for (const action of ["preview", "import"]) {
    const response = await request.post(`/api/admin/vocabulary/${action}`, {
      multipart: { file, importId: "2ce63cba-b008-44fe-93cb-9642f43e643a" },
    });
    expect(response.status()).toBe(401);
  }
});
