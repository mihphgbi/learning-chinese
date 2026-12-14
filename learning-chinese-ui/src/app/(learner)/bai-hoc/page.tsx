"use client";

import { ArrowRightOutlined, BookOutlined, ReadOutlined } from "@ant-design/icons";
import { Alert } from "antd";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ServiceUnavailable } from "@/components/common/feedback/service-unavailable";
import { StudyPageHeader } from "@/components/common/layout/study-page-header";
import { HttpStatus } from "@/constants/http-status";
import { HOME_PATH, LESSONS_PATH } from "@/constants/paths";
import { useLearnerData } from "@/hooks/use-learner-data";
import { getLessonCatalog } from "@/services/lessons/service";

export default function LessonCatalogPage() {
  const { data: catalog, status } = useLearnerData(getLessonCatalog);
  if (status === HttpStatus.CONFLICT) redirect(HOME_PATH);
  if (catalog === undefined) return null;
  if (!catalog) return <ServiceUnavailable />;

  return (
    <div className="grid gap-5 sm:gap-7">
      <StudyPageHeader title="Bài học" description={<>Từ vựng <strong className="text-app-primary">{catalog.levelCode}</strong></>} icon={<ReadOutlined />} back={{ href: HOME_PATH, label: "Trang chủ" }} />
      {catalog.lessons.length > 0 ? (
        <ul aria-label="Danh sách bài khóa" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {catalog.lessons.map(({ id, title }) => (
            <li key={id}>
              <Link
                href={`${LESSONS_PATH}/${id}`}
                prefetch={false}
                className="group flex h-full min-h-20 items-center gap-3 rounded-2xl border border-app-border bg-app-surface px-3.5 py-3 text-body font-semibold hover:border-app-primary hover:text-app-primary hover:shadow-app-card motion-safe:transition-[translate,border-color,box-shadow] motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-app-primary sm:px-4"
              >
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-app-study-mint text-section text-app-primary"><BookOutlined /></span>
                <span className="min-w-0 grow wrap-anywhere">{title}</span>
                <ArrowRightOutlined aria-hidden="true" className="shrink-0 text-app-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Alert type="info" showIcon title="Chưa có bài khóa cho trình độ này" />
      )}
    </div>
  );
}
