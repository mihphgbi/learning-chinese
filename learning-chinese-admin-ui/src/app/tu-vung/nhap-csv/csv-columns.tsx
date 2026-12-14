import type { TableColumnsType } from "antd";
import { VocabularyExample } from "../../../components/common/vocabulary/vocabulary-example";
import { noLessonLabel, unassignedLabel } from "../constants";
import type { CsvRow } from "../../../services/vocabulary/csv-types";

export const csvColumns: TableColumnsType<CsvRow> = [
  { title: "Dòng", dataIndex: "line", width: 70, align: "right" },
  { title: "Chữ Hán", dataIndex: "hanzi", width: 110, render: (value: string) => <span lang="zh-Hans" className="wrap-anywhere">{value}</span> },
  { title: "Pinyin", dataIndex: "pinyin", width: 130, className: "wrap-anywhere" },
  { title: "Nghĩa tiếng Việt", dataIndex: "meaningVi", width: 225, className: "whitespace-pre-line wrap-anywhere" },
  { title: "Câu ví dụ", dataIndex: "example", width: 240, render: (example: CsvRow["example"]) => <VocabularyExample example={example} /> },
  { title: "Từ loại", dataIndex: "partOfSpeech", width: 120, className: "wrap-anywhere", render: (value: CsvRow["partOfSpeech"]) => value || "—" },
  { title: "Cấp độ", dataIndex: "level", width: 115, className: "wrap-anywhere", render: (value: CsvRow["level"]) => value || unassignedLabel },
  { title: "Bài khóa", dataIndex: "lesson", width: 160, className: "wrap-anywhere", render: (value: CsvRow["lesson"]) => value || noLessonLabel },
  { title: "Trạng thái", dataIndex: "status", width: 125, className: "wrap-anywhere" },
  {
    title: "Kiểm tra", dataIndex: "errors", width: 250,
    render: (errors: CsvRow["errors"]) => errors.length ? (
      <ul className="list-disc space-y-1 pl-4">
        {errors.map((error) => <li key={error}>{error}</li>)}
      </ul>
    ) : "Hợp lệ",
  },
];
