import { useLayoutEffect, useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "evitrace.theme";
// The public site saved its choice separately before the themes were merged.
const LEGACY_SITE_KEY = "evitrace.site-theme";
const LIGHT_QUERY = "(prefers-color-scheme: light)";
const listeners = new Set<() => void>();

/** Runs while the HTML is parsed, so the default light theme does not flash dark first. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${STORAGE_KEY}")||localStorage.getItem("${LEGACY_SITE_KEY}");if(t!=="dark"&&!(t==="system"&&!matchMedia("${LIGHT_QUERY}").matches))document.currentScript.parentElement.dataset.theme="light"}catch(e){}`;

const isPreference = (value: string | null): value is ThemePreference =>
  value === "system" || value === "light" || value === "dark";

const readPreference = (): ThemePreference => {
  try {
    const stored =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_SITE_KEY);
    return isPreference(stored) ? stored : "light";
  } catch {
    return "light";
  }
};

let preference: ThemePreference | null = null;

const getPreference = (): ThemePreference => (preference ??= readPreference());

const getResolved = (): ResolvedTheme => {
  const current = getPreference();
  if (current !== "system") return current;
  return window.matchMedia(LIGHT_QUERY).matches ? "light" : "dark";
};

const subscribe = (listener: () => void) => {
  const media = window.matchMedia(LIGHT_QUERY);
  listeners.add(listener);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
};

export const setThemePreference = (next: ThemePreference) => {
  preference = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The choice still applies until the page reloads.
  }
  listeners.forEach((listener) => listener());
};

export const useThemePreference = (): ThemePreference =>
  useSyncExternalStore(subscribe, getPreference, () => "light");

export const useResolvedTheme = (): ResolvedTheme =>
  useSyncExternalStore(subscribe, getResolved, () => "light");

/** Puts the theme class on the document while a sign-in or app screen is mounted. */
export const AppThemeScope = () => {
  const theme = useResolvedTheme();

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    return () => root.classList.remove("dark");
  }, [theme]);

  return null;
};
