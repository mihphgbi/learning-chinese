"use client";

import { Alert, Button, Table, Upload, type TableColumnsType } from "antd";
import { useState } from "react";
import { adminUnavailableMessage, postAdmin } from "../../../lib/auth-client";

type Row = {
  line: number;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech: string | null;
  level: string;
  status: string;
  errors: string[];
};

type Preview = { importId: string; rows: Row[]; invalidCount: number };

const maxFileSize = 1024 * 1024;
const template = "\ufeffhanzi,pinyin,meaning_vi,part_of_speech,level,status\r\n书,shū,sách,Danh từ,HSK1,DRAFT\r\n学习,xuéxí,học tập,Động từ,,DRAFT\r\n";
const templateUrl = `data:text/csv;charset=utf-8,${encodeURIComponent(template)}`;

const columns: TableColumnsType<Row> = [
  { title: "Dòng", dataIndex: "line", width: 70, align: "right" },
  { title: "Chữ Hán", dataIndex: "hanzi", width: 110, render: (value: string) => <span lang="zh-Hans" className="wrap-anywhere">{value}</span> },
  { title: "Pinyin", dataIndex: "pinyin", width: 130, className: "wrap-anywhere" },
  { title: "Nghĩa tiếng Việt", dataIndex: "meaningVi", width: 225, className: "whitespace-pre-line wrap-anywhere" },
  { title: "Từ loại", dataIndex: "partOfSpeech", width: 120, className: "wrap-anywhere", render: (value: Row["partOfSpeech"]) => value || "—" },
  { title: "Cấp độ", dataIndex: "level", width: 115, className: "wrap-anywhere", render: (value: Row["level"]) => value || "Chưa xếp cấp" },
  { title: "Trạng thái", dataIndex: "status", width: 125, className: "wrap-anywhere" },
  {
    title: "Kiểm tra", dataIndex: "errors", width: 250,
    render: (errors: Row["errors"]) => errors.length ? (
      <ul className="list-disc space-y-1 pl-4">
        {errors.map((error) => <li key={error}>{error}</li>)}
      </ul>
    ) : "Hợp lệ",
  },
];

async function uploadCsv<T>(action: "preview" | "import", file: File, importId?: string): Promise<T> {
  const form = new FormData();
  form.set("file", file);
  if (importId) form.set("importId", importId);

  let response: Response;
  try {
    response = await postAdmin(`vocabulary/${action}`, form, 20000);
  } catch {
    const message = action === "import" ? "Chưa xác nhận được kết quả. Bạn có thể bấm nhập lại cho tệp này." : adminUnavailableMessage;
    throw new Error(message);
  }
  if (response.status === 401) {
    window.location.assign("/login");
    throw new Error("Phiên đã hết hạn. Vui lòng đăng nhập lại.");
  }
  if (response.status === 413) throw new Error("Tệp CSV vượt quá 1 MB.");
  if (response.status === 400) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || "Không đọc được tệp CSV.");
  }
  if (!response.ok) throw new Error(adminUnavailableMessage);
  return response.json();
}

export function VocabularyCsvImport() {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [pending, setPending] = useState<"preview" | "import">();
  const [error, setError] = useState("");
  const [importedCount, setImportedCount] = useState<number>();

  async function previewFile(selected: File) {
    setFile(selected);
    setPreview(undefined);
    setImportedCount(undefined);
    setError("");
    if (selected.size > maxFileSize) {
      setError("Tệp CSV vượt quá 1 MB.");
      return;
    }

    setPending("preview");
    try {
      setPreview(await uploadCsv<Preview>("preview", selected));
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
      const result = await uploadCsv<{ importedCount: number }>("import", file, preview.importId);
      setImportedCount(result.importedCount);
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
        <p className="text-caption text-app-muted">Có thể để trống từ loại và cấp độ.</p>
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
            <Button loading={pending === "preview"} disabled={pending === "import"}>Chọn tệp CSV</Button>
          </Upload>
          <a href={templateUrl} download="mau-tu-vung.csv" className="rounded-sm font-semibold text-app-primary hover:underline">Tải CSV mẫu</a>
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
          <Table<Row>
            aria-label="Xem trước từ vựng"
            columns={columns}
            dataSource={preview.rows}
            rowKey="line"
            size="small"
            scroll={{ x: 1145 }}
            pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true, size: "small" }}
          />
          <div>
            <Button type="primary" onClick={importFile} loading={pending === "import"} disabled={preview.invalidCount > 0 || importedCount !== undefined}>
              Nhập {preview.rows.length} từ vựng
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
