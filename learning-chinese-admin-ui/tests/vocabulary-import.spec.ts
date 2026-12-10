import { expect, test } from "@playwright/test";
import { adminTestPassword, adminTestUsername } from "../playwright.config";

test("previews CSV in a table, flags errors and imports only after confirmation", async ({ page }) => {
  await page.goto("/tu-vung/nhap-csv");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Tên đăng nhập").fill(adminTestUsername);
  await page.getByLabel("Mật khẩu").fill(adminTestPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.getByRole("link", { name: "Nhập từ vựng CSV" }).click();

  const fileInput = page.locator('input[type="file"]');
  const table = page.getByRole("table");
  await fileInput.setInputFiles({
    name: "tu-vung-loi.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("hanzi,pinyin,meaning_vi,level\n朋友,péng you,bạn bè,HSK99\n"),
  });
  await expect(table.getByRole("columnheader", { name: "Chữ Hán" })).toBeVisible();
  await expect(table.getByRole("row").filter({ hasText: "朋友" })).toContainText("Cấp độ không có trong danh mục HSK.");
  await expect(page.getByRole("button", { name: "Nhập 1 từ vựng" })).toBeDisabled();

  await fileInput.setInputFiles({
    name: "tu-vung.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("\uFEFFhanzi,pinyin,meaning_vi,part_of_speech,level,status\r\n朋友,péng you,\"bạn bè, bạn hữu\",Danh từ,,\r\n"),
  });
  await expect(table.getByRole("cell", { name: "bạn bè, bạn hữu", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "Danh từ", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "Chưa xếp cấp", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "DRAFT", exact: true })).toBeVisible();
  await expect(page.getByText("Đã nhập 1 từ vựng.")).toHaveCount(0);
  const viewport = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, width: window.innerWidth }));
  expect(viewport.content).toBe(viewport.width);

  const confirm = page.getByRole("button", { name: "Nhập 1 từ vựng" });
  await confirm.click();
  await expect(page.getByText("Đã nhập 1 từ vựng.")).toBeVisible();
  await expect(confirm).toBeDisabled();
});

test("protects preview and import from unauthenticated requests", async ({ request }) => {
  const csrf = await request.get("/api/admin/auth/csrf");
  const { headerName, token } = await csrf.json();
  const file = { name: "tu-vung.csv", mimeType: "text/csv", buffer: Buffer.from("hanzi,pinyin,meaning_vi,level\n") };

  for (const action of ["preview", "import"]) {
    const response = await request.post(`/api/admin/vocabulary/${action}`, {
      headers: { [headerName]: token },
      multipart: { file, importId: "2ce63cba-b008-44fe-93cb-9642f43e643a" },
    });
    expect(response.status()).toBe(401);
  }
});
