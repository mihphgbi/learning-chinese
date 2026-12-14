import { AdminPanel } from "../../components/common/layout/admin-panel";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <AdminPanel title="Đăng nhập quản trị">
      <LoginForm />
    </AdminPanel>
  );
}
