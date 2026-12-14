import { adminUnavailableMessage } from "../../constants/backend";
import { requestAdmin } from "../http/client";
import type { CsvAction, CsvImportResult, CsvPreview } from "./csv-types";

const CSV_REQUEST_TIMEOUT_MS = 20_000;

async function uploadCsv<T>(action: CsvAction, file: File, importId?: string): Promise<T | null> {
  const form = new FormData();
  form.set("file", file);
  if (importId) form.set("importId", importId);

  let response: Response;
  try {
    response = await requestAdmin(`/api/admin/vocabulary/${action}`, { method: "POST", body: form }, CSV_REQUEST_TIMEOUT_MS);
  } catch {
    const message = action === "import" ? "Chưa xác nhận được kết quả. Bạn có thể bấm nhập lại cho tệp này." : adminUnavailableMessage;
    throw new Error(message);
  }
  if (response.status === 401) return null;
  if (response.status === 413) throw new Error("Tệp CSV vượt quá 1 MB.");
  if (response.status === 400) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || "Không đọc được tệp CSV.");
  }
  if (!response.ok) throw new Error(adminUnavailableMessage);
  return response.json();
}

export function previewVocabularyCsv(file: File) {
  return uploadCsv<CsvPreview>("preview", file);
}

export function importVocabularyCsv(file: File, importId: string) {
  return uploadCsv<CsvImportResult>("import", file, importId);
}
