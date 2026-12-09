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
            <p className="break-all text-caption text-app-muted">{session.profile.email}</p>
          </div>
          <SignOut />
        </div>
      )}
    </AdminPanel>
  );
}
