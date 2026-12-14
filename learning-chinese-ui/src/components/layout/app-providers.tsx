"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, Switch, theme } from "antd";
import Image from "next/image";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/common/feedback/toast-provider";
import { PageContainer } from "@/components/common/layout/page-container";
import { APP_LOGO_PATH, APP_TITLE, COLOR_MODE_STORAGE_KEY } from "@/constants/app";
import type { ColorMode } from "@/theme/color-mode";
import { createColorModeStore } from "@/theme/color-mode-storage";
import { getAntDesignTheme, getThemeVariables } from "@/theme/tokens";

function getLearnerTheme(mode: ColorMode, algorithm: typeof theme.defaultAlgorithm) {
  const sharedTheme = getAntDesignTheme(mode, algorithm);
  return {
    ...sharedTheme,
    components: {
      ...sharedTheme.components,
      Switch: {
        trackHeightSM: 24,
        trackMinWidthSM: 40,
        trackPadding: 4,
        handleSizeSM: 16,
        handleBg: "var(--app-switch-thumb)",
        handleShadow: "var(--app-switch-thumb-shadow)",
      },
    },
  };
}

const antThemes = {
  light: getLearnerTheme("light", theme.defaultAlgorithm),
  dark: getLearnerTheme("dark", theme.darkAlgorithm),
};

const { subscribe, getSnapshot, getServerSnapshot, setMode } = createColorModeStore(COLOR_MODE_STORAGE_KEY);

export function AppProviders({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <AntdRegistry layer>
      <ConfigProvider theme={antThemes[mode]}>
        <div data-color-mode={mode} style={getThemeVariables(mode)} className="flex min-h-dvh flex-col bg-app-canvas font-sans text-body text-app-ink">
          <header className="border-b border-app-border bg-app-surface">
            <PageContainer>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5 sm:py-3">
                <div className="flex items-center gap-2.5 font-semibold">
                  <Image src={APP_LOGO_PATH} alt="" width={36} height={36} className="size-9 shrink-0 rounded-xl bg-app-accent-surface" />
                  {APP_TITLE}
                </div>
                <div className="flex items-center">
                  <label htmlFor="learner-color-mode" className="cursor-pointer text-caption">Chế độ tối</label>
                  <Switch
                    id="learner-color-mode"
                    className="learner-color-switch"
                    styles={{ root: { background: "transparent" } }}
                    size="small"
                    checked={mode === "dark"}
                    onChange={(checked) => setMode(checked ? "dark" : "light")}
                  />
                </div>
              </div>
            </PageContainer>
          </header>
          <ToastProvider>{children}</ToastProvider>
        </div>
      </ConfigProvider>
    </AntdRegistry>
  );
}
