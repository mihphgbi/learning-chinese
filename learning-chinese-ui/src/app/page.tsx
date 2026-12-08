import Link from "next/link";
import { getCurrentProfile } from "../lib/auth-server";
import { BackendConnection } from "./backend-connection";
import { SignOut } from "./sign-out";

export default async function Home() {
  const profile = await getCurrentProfile();
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <section className="grid gap-5 rounded-xl border border-app-border bg-app-surface p-6 sm:p-8">
        <h1 className="text-title font-semibold tracking-tight">
          {profile ? `Chào ${profile.displayName}` : "Học tiếng Trung"}
        </h1>
        {profile ? (
          <SignOut />
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className="rounded-lg bg-app-primary px-4 py-2 font-semibold text-app-surface">Đăng nhập</Link>
            <Link href="/register" className="font-semibold text-app-primary underline underline-offset-4">Đăng ký</Link>
          </div>
        )}
      </section>
      <BackendConnection />
    </div>
  );
}
