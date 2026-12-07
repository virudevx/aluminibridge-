"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "alumnibridge.theme";
const THEME_EVENT = "alumnibridge-theme-change";

function readTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_EVENT, handler);
  };
}

function emptySubscribe(): () => void {
  return () => {};
}

/**
 * Accessible light/dark theme switcher persisted in localStorage.
 * Reserves a fixed 44x44px hit target before hydration to avoid header layout shifts.
 */
export function ThemeToggle() {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const theme = useSyncExternalStore(subscribeTheme, readTheme, (): ThemeMode => "light");

  useEffect(() => {
    if (!isHydrated) return;
    document.documentElement.dataset.theme = theme;
  }, [isHydrated, theme]);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Safe fallback when storage is unavailable
    }
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new CustomEvent(THEME_EVENT));
  };

  if (!isHydrated) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-[44px] w-[44px] shrink-0 rounded-lg border border-transparent"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#475569] hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
