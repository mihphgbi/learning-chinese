import type { TableColumnsType } from "antd";
import { VocabularyExample } from "../../components/common/vocabulary/vocabulary-example";
import { noLessonLabel, unassignedLabel } from "./constants";
import type { VocabularyWord } from "../../services/vocabulary/types";

export const wordColumns: TableColumnsType<VocabularyWord> = [
  { title: "Chữ Hán", dataIndex: "hanzi", width: 105, render: (value: string) => <span lang="zh-Hans" className="wrap-anywhere">{value}</span> },
  { title: "Pinyin", dataIndex: "pinyin", width: 130, className: "wrap-anywhere" },
  { title: "Nghĩa tiếng Việt", dataIndex: "meaningVi", width: 220, className: "whitespace-pre-line wrap-anywhere" },
  { title: "Câu ví dụ", dataIndex: "example", width: 240, render: (example: VocabularyWord["example"]) => <VocabularyExample example={example} /> },
  { title: "Từ loại", dataIndex: "partOfSpeech", width: 125, className: "wrap-anywhere", render: (value: VocabularyWord["partOfSpeech"]) => value || "—" },
  { title: "Cấp độ", dataIndex: "levelCode", width: 115, render: (value: VocabularyWord["levelCode"]) => value || unassignedLabel },
  { title: "Bài khóa", dataIndex: "lessonTitle", width: 160, className: "wrap-anywhere", render: (title: string | null) => title || noLessonLabel },
  { title: "Trạng thái", dataIndex: "status", width: 125, render: (value: VocabularyWord["status"]) => value === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp" },
];
