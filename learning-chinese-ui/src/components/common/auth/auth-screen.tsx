import Image from "next/image";
import Link from "next/link";
import type { ComponentProps } from "react";
import { LOGIN_PATH, REGISTER_PATH } from "@/constants/paths";
import { AuthForm } from "./auth-form";

export function AuthScreen({ mode }: ComponentProps<typeof AuthForm>) {
  const registering = mode === "register";

  return (
    <div className="grid flex-1 grid-rows-[auto_1fr] bg-app-surface lg:grid-cols-2 lg:grid-rows-1">
      <figure className="relative isolate flex min-h-18 items-end overflow-hidden bg-app-hero px-5 py-3 min-[360px]:min-h-27 sm:min-h-36 sm:px-8 lg:order-last lg:px-12 lg:py-11 xl:px-16">
        <Image src="/images/auth-courtyard.webp" alt="" fill preload sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[center_27%] lg:object-center" />
        <div className="absolute inset-0 bg-linear-to-r from-app-hero/95 via-app-hero/40 to-transparent lg:bg-linear-to-t lg:from-app-hero lg:via-app-hero/25 lg:via-45%" />
        <figcaption className="relative flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-app-hero-ink lg:grid lg:gap-2">
          <span lang="zh-Hans" className="text-title font-semibold lg:text-hanzi">你好</span>
          <span className="text-caption font-semibold text-app-hero-muted lg:text-body"><span lang="zh-Latn">Nǐ hǎo</span> · Xin chào</span>
        </figcaption>
      </figure>
      <section
        aria-labelledby="auth-heading"
        className="flex min-w-0 justify-center bg-app-surface px-5 py-3 min-[360px]:pt-4 min-[360px]:pb-5 sm:px-8 sm:pt-7 sm:pb-8 lg:px-12 lg:pt-[clamp(4rem,12svh,8rem)]"
      >
        <div className="w-full max-w-md min-w-0">
          <AuthForm key={mode} mode={mode} />
          <nav aria-label="Tài khoản" className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 border-t border-app-border pt-1 text-caption text-app-muted min-[360px]:mt-4 min-[360px]:pt-2 sm:mt-6 sm:pt-3">
            <span>{registering ? "Đã có tài khoản?" : "Chưa có tài khoản?"}</span>
            <Link href={registering ? LOGIN_PATH : REGISTER_PATH} className="inline-flex min-h-9 items-center rounded-md px-1 font-bold text-app-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-primary">
              {registering ? "Đăng nhập" : "Đăng ký"}
            </Link>
          </nav>
        </div>
      </section>
    </div>
  );
}
