"use client";

import { createContext, useContext } from "react";

type ToastOptions = {
  type: "success" | "error" | "warning" | "info";
  title: string;
  key?: string;
};

export type ShowToast = (options: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error("useToast must be used inside ToastProvider");
  return showToast;
}
