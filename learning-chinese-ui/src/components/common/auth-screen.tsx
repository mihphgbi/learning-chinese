import Paper from "@mui/material/Paper";
import type { ComponentProps } from "react";
import { AuthForm } from "./auth-form";
import { RouteButton } from "./route-button";

const accountLinks = [
  { mode: "login", href: "/login", label: "Đăng nhập" },
  { mode: "register", href: "/register", label: "Đăng ký" },
] as const;

export function AuthScreen(props: ComponentProps<typeof AuthForm>) {
  return (
    <div className="digital-backdrop mx-auto grid w-full max-w-6xl justify-items-center border-app-border px-3 py-2 min-[360px]:py-3 sm:px-6 md:my-3 md:w-[calc(100%_-_3rem)] md:rounded-3xl md:border md:py-4">
      <Paper component="section" aria-labelledby="auth-heading" variant="outlined" className="w-full max-w-lg min-w-0 overflow-hidden rounded-3xl shadow-md">
        <div aria-hidden="true" className="h-1 bg-linear-to-r from-app-primary via-app-primary/40 to-app-primary" />
        <div className="@container p-3 sm:px-5 sm:py-4">
          <nav aria-label="Tài khoản" className="mb-3 grid grid-cols-2 gap-0.5 rounded-xl border border-app-border bg-app-canvas p-0.5">
            {accountLinks.map(({ mode, href, label }) => {
              const current = mode === props.mode;

              return (
                <RouteButton
                  key={mode}
                  href={href}
                  aria-current={current ? "page" : undefined}
                  variant={current ? "contained" : "text"}
                  className={`min-h-10 min-w-0 rounded-lg px-2 sm:min-h-9 ${current ? "" : "text-app-muted"}`}
                >
                  {label}
                </RouteButton>
              );
            })}
          </nav>
          <AuthForm {...props} />
        </div>
      </Paper>
    </div>
  );
}
