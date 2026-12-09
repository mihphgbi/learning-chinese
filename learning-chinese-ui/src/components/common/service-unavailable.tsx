import { Alert } from "antd";
import { PageContainer } from "./page-container";

export function ServiceUnavailable() {
  return (
    <PageContainer>
      <div className="py-6">
        <Alert type="error" showIcon title="Chưa kết nối được với máy chủ" description="Vui lòng tải lại trang để thử lại." />
      </div>
    </PageContainer>
  );
}
