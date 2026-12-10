import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPanel } from "../components/common/admin-panel";
import { adminUnavailableMessage } from "../lib/auth-client";
import { getAdminSession } from "../lib/auth-server";
import { SignOut } from "./sign-out";

export default async function AdminHome() {
  const session = await getAdminSession();
  if (session.status === "anonymous") redirect("/login");

  return (
    <AdminPanel title="Trang quản trị">
      {session.status === "unavailable" ? (
        <p role="status">{adminUnavailableMessage}</p>
      ) : (
        <div className="grid gap-5">
          <div>
            <p className="font-semibold">{session.profile.displayName}</p>
            <p className="break-all text-caption text-app-muted">{session.profile.username}</p>
          </div>
          <Link href="/tu-vung" className="justify-self-start rounded-sm font-semibold text-app-primary hover:underline">
            Danh sách từ vựng
          </Link>
          <Link href="/tu-vung/nhap-csv" className="justify-self-start rounded-sm font-semibold text-app-primary hover:underline">
            Nhập từ vựng CSV
          </Link>
          <SignOut />
        </div>
      )}
    </AdminPanel>
  );
}
