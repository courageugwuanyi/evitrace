const ANON_ID_STORAGE_KEY = "evitrace_anon_id";

function createAnonId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `anon_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Stable pre-auth identity stored in localStorage (D4). */
export function getOrCreateAnonId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(ANON_ID_STORAGE_KEY)?.trim();
    if (existing && existing.length >= 8) return existing;
    const next = createAnonId();
    window.localStorage.setItem(ANON_ID_STORAGE_KEY, next);
    return next;
  } catch {
    return null;
  }
}

export function readAnonId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ANON_ID_STORAGE_KEY)?.trim() || null;
  } catch {
    return null;
  }
}
