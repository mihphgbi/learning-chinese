import { DashboardOutlined, FormOutlined, MessageOutlined, PictureOutlined, QuestionCircleOutlined, ReadOutlined } from "@ant-design/icons";
import type { FeatureCardTone } from "@/components/common/card/feature-card";
import type { PracticeQuestion } from "@/services/practice/types";
import { QUIZ_PATH, VOCABULARY_REVIEW_PATH } from "./paths";

export const PRACTICE_ACTIVITIES: { title: string; description: string; Icon: typeof ReadOutlined; href?: string; tone?: FeatureCardTone }[] = [
  { title: "Ôn từ vựng", description: "Ôn lại từ và cụm từ theo cấp độ HSK.", Icon: ReadOutlined, href: VOCABULARY_REVIEW_PATH },
  { title: "Trắc nghiệm", description: "Kiểm tra kiến thức qua câu hỏi chọn đáp án.", Icon: QuestionCircleOutlined, href: QUIZ_PATH, tone: "gold" },
  { title: "Luyện phản xạ", description: "Tập phản hồi nhanh bằng tiếng Trung.", Icon: DashboardOutlined, tone: "rose" },
  { title: "Chat với AI", description: "Thực hành hội thoại qua tin nhắn.", Icon: MessageOutlined },
  { title: "Viết đoạn văn theo chủ đề và AI chấm điểm", description: "Viết theo đề và nhận nhận xét về bài viết.", Icon: FormOutlined, tone: "gold" },
  { title: "Mô tả tranh", description: "Dùng tiếng Trung để mô tả hình ảnh.", Icon: PictureOutlined },
];

export const PRACTICE_QUESTION_LABELS: Record<PracticeQuestion["type"], string> = {
  MULTIPLE_CHOICE: "Trắc nghiệm",
  FILL_IN_BLANK: "Điền vào chỗ trống",
  WRITING: "Viết đoạn văn",
};
