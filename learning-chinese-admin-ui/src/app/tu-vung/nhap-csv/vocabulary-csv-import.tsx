"use client";

import { Alert, Table, Upload } from "antd";
import { useState } from "react";
import { TextButton } from "../../../components/common/button/text-button";
import { adminUnavailableMessage } from "../../../constants/backend";
import { csvColumns } from "./csv-columns";
import { CSV_MAX_FILE_SIZE, CSV_TEMPLATE_URL } from "./csv-constants";
import type { CsvAction, CsvPreview, CsvRow } from "../../../services/vocabulary/csv-types";
import { importVocabularyCsv, previewVocabularyCsv } from "../../../services/vocabulary/csv";

export function VocabularyCsvImport() {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<CsvPreview>();
  const [pending, setPending] = useState<CsvAction>();
  const [error, setError] = useState("");
  const [importedCount, setImportedCount] = useState<number>();

  async function previewFile(selected: File) {
    setFile(selected);
    setPreview(undefined);
    setImportedCount(undefined);
    setError("");
    if (selected.size > CSV_MAX_FILE_SIZE) {
      setError("Tệp CSV vượt quá 1 MB.");
      return;
    }

    setPending("preview");
    try {
      const result = await previewVocabularyCsv(selected);
      if (result) setPreview(result);
      else window.location.assign("/login");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : adminUnavailableMessage);
    } finally {
      setPending(undefined);
    }
  }

  async function importFile() {
    if (!file || !preview || preview.invalidCount > 0 || importedCount !== undefined || pending) return;

    setError("");
    setPending("import");
    try {
      const result = await importVocabularyCsv(file, preview.importId);
      if (result) setImportedCount(result.importedCount);
      else window.location.assign("/login");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : adminUnavailableMessage);
    } finally {
      setPending(undefined);
    }
  }

  return (
    <>
      <div className="grid min-w-0 gap-3">
        <p className="text-app-muted">Chọn tệp CSV UTF-8 tối đa 1 MB và 1.000 dòng dữ liệu.</p>
        <p className="text-caption text-app-muted">Từ vựng tự động xuất bản khi nhập. Để gán vào bài khóa, điền đúng tên bài đã tạo vào <code>lesson</code> và cấp HSK của bài vào <code>level</code> hoặc <code>level_id</code>.</p>
        <p className="text-caption text-app-muted">Để thêm câu ví dụ, điền câu tiếng Trung vào <code>example_zh</code>. Cột <code>example_vi</code> dùng cho bản dịch tiếng Việt nếu có.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Upload
            accept=".csv,text/csv"
            showUploadList={false}
            disabled={pending !== undefined}
            beforeUpload={(selected) => {
              void previewFile(selected);
              return Upload.LIST_IGNORE;
            }}
          >
            <TextButton label="Chọn tệp CSV" loading={pending === "preview"} disabled={pending === "import"} />
          </Upload>
          <a href={CSV_TEMPLATE_URL} download="mau-tu-vung.csv" className="rounded-sm font-semibold text-app-primary hover:underline">Tải CSV mẫu</a>
        </div>
        {file && <p className="wrap-anywhere text-caption text-app-muted">Đã chọn {file.name}</p>}
      </div>
      {error && <Alert type="error" title={error} showIcon />}
      {importedCount !== undefined && <Alert type="success" title={`Đã nhập ${importedCount} từ vựng.`} showIcon />}
      {preview && (
        <section className="grid min-w-0 grid-cols-1 gap-3" aria-labelledby="preview-title">
          <h2 id="preview-title" className="text-section font-semibold">Xem trước dữ liệu</h2>
          <p className="text-caption text-app-muted" role="status">{preview.rows.length} dòng dữ liệu · {preview.invalidCount} dòng lỗi</p>
          {preview.invalidCount > 0 && <Alert type="warning" title="Hãy sửa các dòng lỗi trong tệp và tải lại trước khi nhập." showIcon />}
          <Table<CsvRow>
            aria-label="Xem trước từ vựng"
            columns={csvColumns}
            dataSource={preview.rows}
            rowKey="line"
            size="small"
            scroll={{ x: 1545 }}
            pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true, size: "small" }}
          />
          <div>
            <TextButton
              label={`Nhập ${preview.rows.length} từ vựng`}
              variant="primary"
              onClick={importFile}
              loading={pending === "import"}
              disabled={preview.invalidCount > 0 || importedCount !== undefined}
            />
          </div>
        </section>
      )}
    </>
  );
}
