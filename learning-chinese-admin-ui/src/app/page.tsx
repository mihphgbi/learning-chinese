"use client";

import Link from "next/link";
import { AdminPanel } from "../components/common/layout/admin-panel";
import { adminUnavailableMessage } from "../constants/backend";
import { getAdminProfile } from "../services/auth/service";
import { useAdminPageData } from "../hooks/use-admin-page-data";
import { SignOut } from "./sign-out";

export default function AdminHome() {
  const { data: profile } = useAdminPageData(getAdminProfile);

  return (
    <AdminPanel title="Trang quản trị">
      {profile === null && (
        <p role="status">{adminUnavailableMessage}</p>
      )}
      {profile && (
        <div className="grid gap-5">
          <div>
            <p className="font-semibold">{profile.displayName}</p>
            <p className="break-all text-caption text-app-muted">{profile.username}</p>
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
