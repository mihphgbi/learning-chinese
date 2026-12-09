import { redirect } from "next/navigation";
import { AdminPanel } from "../../components/common/admin-panel";
import { getAdminSession } from "../../lib/auth-server";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getAdminSession();
  if (session.status === "authenticated") redirect("/");

  return (
    <AdminPanel title="Đăng nhập quản trị">
      <LoginForm />
    </AdminPanel>
  );
}
