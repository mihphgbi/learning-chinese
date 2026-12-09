"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, Switch, theme } from "antd";
import { useState, type ReactNode } from "react";
import type { ColorMode } from "../../../learning-chinese-ui/src/theme/color-mode";
import { getAntDesignTheme, getThemeVariables } from "../../../learning-chinese-ui/src/theme/tokens";
import { adminColorModeCookie } from "../theme/color-mode";

const themes = {
  light: getAntDesignTheme("light", theme.defaultAlgorithm),
  dark: getAntDesignTheme("dark", theme.darkAlgorithm),
};

export function Providers({ initialMode, children }: { initialMode: ColorMode; children: ReactNode }) {
  const [mode, setMode] = useState(initialMode);

  function changeMode(dark: boolean) {
    const nextMode = dark ? "dark" : "light";
    document.cookie = `${adminColorModeCookie}=${nextMode}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setMode(nextMode);
  }

  return (
    <AntdRegistry>
      <ConfigProvider theme={themes[mode]}>
        <div style={getThemeVariables(mode)} data-color-mode={mode} className="flex min-h-dvh flex-col bg-app-canvas font-sans text-body text-app-ink">
          <header className="border-b border-app-border bg-app-surface">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5 font-semibold">
                <span aria-hidden="true" lang="zh-Hans" className="grid size-9 place-items-center rounded-lg bg-app-primary text-section text-app-on-primary">学</span>
                Học tiếng Trung
              </div>
              <div className="flex items-center gap-2 text-caption text-app-muted">
                <span id="admin-color-mode-label">Chế độ tối</span>
                <Switch aria-labelledby="admin-color-mode-label" checked={mode === "dark"} onChange={changeMode} />
              </div>
            </div>
          </header>
          <main className="grid flex-1 place-items-center px-4 py-8 sm:py-12">{children}</main>
        </div>
      </ConfigProvider>
    </AntdRegistry>
  );
}
