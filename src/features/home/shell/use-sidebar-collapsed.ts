import { useCallback, useState } from "react";

const STORAGE_KEY = "evitrace.sidebar-collapsed";

const readCollapsed = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Saved in the browser because each route mounts its own copy of the app shell. */
export const useSidebarCollapsed = (): [boolean, () => void] => {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggle = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Storage can be blocked. The choice still applies on this page.
    }
  }, [collapsed]);

  return [collapsed, toggle];
};
