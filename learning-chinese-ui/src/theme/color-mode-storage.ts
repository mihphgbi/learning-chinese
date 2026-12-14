import type { ColorMode } from "./color-mode";

export function createColorModeStore(key: string) {
  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }

  function getSnapshot(): ColorMode {
    return localStorage.getItem(key) === "dark" ? "dark" : "light";
  }

  function getServerSnapshot(): ColorMode {
    return "light";
  }

  function setMode(value: ColorMode) {
    localStorage.setItem(key, value);
    listeners.forEach((listener) => listener());
  }

  return { subscribe, getSnapshot, getServerSnapshot, setMode };
}
