import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import ChatOutlined from "@mui/icons-material/ChatOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import QuizOutlined from "@mui/icons-material/QuizOutlined";
import SpeedOutlined from "@mui/icons-material/SpeedOutlined";
import Link from "next/link";
import { FeatureCard } from "../../components/common/feature-card";
import { PageContainer } from "../../components/common/page-container";
import { ServiceUnavailable } from "../../components/common/service-unavailable";
import { getPracticeLevel } from "../../lib/auth-server";

const activities = [
  { title: "Ôn từ vựng", description: "Ôn lại từ và cụm từ theo cấp độ HSK.", Icon: AutoStoriesOutlined, href: "/luyen-tap/on-tu-vung" },
  { title: "Trắc nghiệm", description: "Kiểm tra kiến thức qua câu hỏi chọn đáp án.", Icon: QuizOutlined },
  { title: "Luyện phản xạ", description: "Tập phản hồi nhanh bằng tiếng Trung.", Icon: SpeedOutlined },
  { title: "Chat với AI", description: "Thực hành hội thoại qua tin nhắn.", Icon: ChatOutlined },
  { title: "Viết đoạn văn theo chủ đề và AI chấm điểm", description: "Viết theo đề và nhận nhận xét về bài viết.", Icon: EditNoteOutlined },
  { title: "Mô tả tranh", description: "Dùng tiếng Trung để mô tả hình ảnh.", Icon: AddPhotoAlternateOutlined },
];

export default async function PracticePage() {
  const level = await getPracticeLevel();
  if (!level) return <ServiceUnavailable />;

  return (
    <PageContainer>
      <div className="grid gap-6 py-6 sm:gap-8 sm:py-10">
        <header className="grid gap-3">
          <nav aria-label="Điều hướng"><Link href="/" className="text-caption font-semibold text-app-primary hover:underline">Trang chủ</Link></nav>
          <h1 className="text-title font-bold tracking-tight">Luyện tập</h1>
          <p className="text-body text-app-muted">Chọn dạng bài để luyện tập ở trình độ {level.code}.</p>
        </header>
        <section aria-labelledby="activities-title">
          <h2 id="activities-title" className="mb-4 text-section font-bold">Dạng bài luyện tập</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 md:gap-4">
            {activities.map(({ title, description, Icon, href }) => (
              <FeatureCard key={title} title={title} description={description} icon={<Icon />} href={href} />
            ))}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
