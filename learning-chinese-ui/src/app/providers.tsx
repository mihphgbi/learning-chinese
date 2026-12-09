"use client";

import { AppBar, CssBaseline, FormControlLabel, Switch, Toolbar } from "@mui/material";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, theme } from "antd";
import { ThemeProvider } from "@mui/material/styles";
import { useState, type ReactNode } from "react";
import { PageContainer } from "../components/common/page-container";
import { colorModeCookie, type ColorMode } from "../theme/color-mode";
import { getMuiTheme } from "../theme/mui-theme";
import { getAntDesignTheme, getThemeVariables } from "../theme/tokens";

const themes = { light: getMuiTheme("light"), dark: getMuiTheme("dark") };
const antThemes = {
  light: getAntDesignTheme("light", theme.defaultAlgorithm),
  dark: getAntDesignTheme("dark", theme.darkAlgorithm),
};

export function Providers({ children, initialMode }: { children: ReactNode; initialMode: ColorMode }) {
  const [mode, setMode] = useState(initialMode);

  function changeMode(dark: boolean) {
    const nextMode = dark ? "dark" : "light";
    document.cookie = `${colorModeCookie}=${nextMode}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setMode(nextMode);
  }

  return (
    <ThemeProvider theme={themes[mode]}>
      <CssBaseline />
      <div data-color-mode={mode} style={getThemeVariables(mode)} className="min-h-dvh bg-app-canvas font-sans text-body text-app-ink">
        <AppBar component="header" color="transparent" position="static" elevation={0} className="border-b border-app-border bg-app-surface">
          <PageContainer>
            <Toolbar disableGutters className="min-h-0 flex-wrap justify-between gap-x-3 gap-y-2 py-2.5 sm:py-3">
              <div className="flex items-center gap-2.5 font-semibold">
                <span aria-hidden="true" lang="zh-Hans" className="grid size-9 place-items-center rounded-lg bg-app-primary text-section text-app-on-primary">
                  学
                </span>
                Học tiếng Trung
              </div>
              <FormControlLabel
                className="m-0"
                labelPlacement="start"
                label="Chế độ tối"
                slotProps={{ typography: { variant: "body2" } }}
                control={<Switch size="small" checked={mode === "dark"} onChange={(event) => changeMode(event.target.checked)} slotProps={{ input: { role: "switch" } }} />}
              />
            </Toolbar>
          </PageContainer>
        </AppBar>
        <AntdRegistry>
          <ConfigProvider theme={antThemes[mode]}>{children}</ConfigProvider>
        </AntdRegistry>
      </div>
    </ThemeProvider>
  );
}
