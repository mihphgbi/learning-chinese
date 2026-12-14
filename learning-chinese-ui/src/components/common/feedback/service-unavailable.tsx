import { Alert } from "antd";

export function ServiceUnavailable() {
  return (
    <Alert type="error" showIcon title="Chưa kết nối được với máy chủ" description="Vui lòng tải lại trang để thử lại." />
  );
}
