"use client";

import { useSyncExternalStore } from "react";
import type { ColorMode } from "./color-mode";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useStoredColorMode(key: string) {
  const mode = useSyncExternalStore<ColorMode>(
    subscribe,
    () => localStorage.getItem(key) === "dark" ? "dark" : "light",
    () => "light",
  );

  function setMode(value: ColorMode) {
    localStorage.setItem(key, value);
    listeners.forEach((listener) => listener());
  }

  return [mode, setMode] as const;
}
