"use client";

import { notification } from "antd";
import { useCallback, type ReactNode } from "react";
import { ToastContext, type ShowToast } from "@/hooks/use-toast";

const toastConfig = { placement: "bottomRight", duration: 5, maxCount: 3 } as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [api, holder] = notification.useNotification(toastConfig);
  const showToast = useCallback<ShowToast>(
    ({ type, title, key }) => api.open({
      type,
      title,
      key,
      role: type === "error" ? "alert" : "status",
      closable: { "aria-label": "Đóng thông báo" },
    }),
    [api],
  );

  return (
    <ToastContext.Provider value={showToast}>
      {holder}
      {children}
    </ToastContext.Provider>
  );
}
