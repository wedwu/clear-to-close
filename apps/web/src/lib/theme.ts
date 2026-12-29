import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const key = "ctc-theme";
const listeners = new Set<() => void>();

function stored(): Theme | null {
  try {
    const value = localStorage.getItem(key);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // Storage can be blocked. The choice then lasts until reload.
  }
}

let current: Theme = "light";

function apply(theme: Theme) {
  current = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
  listeners.forEach((l) => l());
}

export function initTheme() {
  apply(stored() ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(key, theme);
  } catch {
    // See stored().
  }
  apply(theme);
}

export const useTheme = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  );
