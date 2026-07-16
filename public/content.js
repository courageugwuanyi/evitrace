const AUTH_SYNC_MESSAGE_TYPE = "AUTH_SYNC_BRIDGE_SESSION";
const AUTH_STATE_CHANGE_MESSAGE_TYPE = "AUTH_STATE_CHANGE";
const AUTH_STATE_CHANGE_EVENT = "EVITRACE_AUTH_STATE_CHANGE";
const SUPABASE_AUTH_KEY_PATTERN = /^sb-.*-auth-token$/i;
const SUPABASE_AUTH_CHUNK_PATTERN = /^(sb-.*-auth-token)(?:\.(\d+))?$/i;
const BASE64_PREFIX = "base64-";
const CONTEXT_INVALIDATED_PATTERN = /extension context invalidated/i;

function isContextInvalidatedMessage(message) {
  return CONTEXT_INVALIDATED_PATTERN.test(String(message ?? ""));
}

function logContextInvalidatedNotice() {
  console.log(
    "[Evitrace] Content script context updated. A simple page refresh will align the fresh runtime.",
  );
}

function getRuntimeSafe() {
  try {
    const runtime = globalThis.chrome?.runtime;
    if (!runtime?.id) return null;
    return runtime;
  } catch (_error) {
    return null;
  }
}

function getRuntimeLastErrorSafe() {
  try {
    return globalThis.chrome?.runtime?.lastError ?? null;
  } catch (_error) {
    return { message: "Extension context invalidated." };
  }
}

function safeSendMessage(message) {
  const runtime = getRuntimeSafe();
  if (!runtime?.sendMessage) return;

  try {
    runtime.sendMessage(message, () => {
      const runtimeError = getRuntimeLastErrorSafe();
      if (!runtimeError) return;
      if (isContextInvalidatedMessage(runtimeError.message)) {
        logContextInvalidatedNotice();
      } else {
        console.error("[Evitrace] Safe send message callback exception:", runtimeError);
      }
    });
  } catch (error) {
    if (isContextInvalidatedMessage(error?.message)) {
      logContextInvalidatedNotice();
    } else {
      console.error("[Evitrace] Safe send message exception:", error);
    }
  }
}

function parseCookieHeader(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex <= 0) continue;
    const name = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch (_error) {
      cookies[name] = rawValue;
    }
  }

  return cookies;
}

function stringFromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function decodeSupabaseCookieValue(value) {
  if (!value) return null;
  if (!value.startsWith(BASE64_PREFIX)) return value;

  let decoded;
  try {
    decoded = stringFromBase64Url(value.slice(BASE64_PREFIX.length));
  } catch (_error) {
    return null;
  }

  try {
    JSON.parse(decoded);
  } catch (_error) {
    return null;
  }

  return decoded;
}

function combineCookieChunks(cookies, storageKey) {
  if (Object.prototype.hasOwnProperty.call(cookies, storageKey)) {
    const single = cookies[storageKey];
    if (typeof single === "string" && single.length > 0) return single;
  }

  const parts = [];
  for (let index = 0; ; index += 1) {
    const chunkName = `${storageKey}.${index}`;
    if (!Object.prototype.hasOwnProperty.call(cookies, chunkName)) break;
    const chunk = cookies[chunkName];
    if (typeof chunk !== "string" || chunk.length === 0) break;
    parts.push(chunk);
  }

  return parts.length > 0 ? parts.join("") : null;
}

function listSupabaseAuthStorageKeys(names) {
  const keys = new Set();
  for (const name of names) {
    const match = name.match(SUPABASE_AUTH_CHUNK_PATTERN);
    if (match?.[1]) keys.add(match[1]);
  }
  return [...keys];
}

function parseSupabaseTokenPayload(rawValue) {
  if (typeof rawValue !== "string" || rawValue.trim().length === 0) return null;

  let parsed;
  try {
    parsed = JSON.parse(rawValue);
  } catch (_error) {
    return null;
  }

  const directAccessToken = parsed?.access_token;
  const directRefreshToken = parsed?.refresh_token;
  if (typeof directAccessToken === "string" && typeof directRefreshToken === "string") {
    return { access_token: directAccessToken, refresh_token: directRefreshToken };
  }

  const nestedSession = parsed?.currentSession ?? parsed?.session;
  const nestedAccessToken = nestedSession?.access_token;
  const nestedRefreshToken = nestedSession?.refresh_token;
  if (typeof nestedAccessToken === "string" && typeof nestedRefreshToken === "string") {
    return { access_token: nestedAccessToken, refresh_token: nestedRefreshToken };
  }

  return null;
}

function findSupabaseAuthTokenInLocalStorage() {
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !SUPABASE_AUTH_KEY_PATTERN.test(key)) continue;
      const value = localStorage.getItem(key);
      const tokens = parseSupabaseTokenPayload(value);
      if (!tokens) continue;
      return { ...tokens, storage_key: key };
    }
  } catch (_error) {
    return null;
  }
  return null;
}

function findSupabaseAuthTokenInCookies() {
  try {
    const cookies = parseCookieHeader(document.cookie ?? "");
    const storageKeys = listSupabaseAuthStorageKeys(Object.keys(cookies));
    for (const storageKey of storageKeys) {
      const combined = combineCookieChunks(cookies, storageKey);
      if (!combined) continue;
      const decoded = decodeSupabaseCookieValue(combined);
      if (!decoded) continue;
      const tokens = parseSupabaseTokenPayload(decoded);
      if (!tokens) continue;
      return { ...tokens, storage_key: storageKey };
    }
  } catch (_error) {
    return null;
  }
  return null;
}

function findSupabaseAuthToken() {
  return findSupabaseAuthTokenInLocalStorage() ?? findSupabaseAuthTokenInCookies();
}

function publishSessionToExtension(tokenData) {
  safeSendMessage({
    type: AUTH_SYNC_MESSAGE_TYPE,
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    storage_key: tokenData.storage_key,
    source_url: location.href,
  });

  safeSendMessage({
    type: AUTH_STATE_CHANGE_MESSAGE_TYPE,
    session: {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
    },
    source_url: location.href,
  });
}

function syncSessionToExtension({ allowClear = false } = {}) {
  const tokenData = findSupabaseAuthToken();
  if (!tokenData) {
    // Avoid false sign-out clears when auth lives in cookies and React has not
    // broadcast INITIAL_SESSION yet, or when localStorage is intentionally empty.
    if (allowClear) {
      safeSendMessage({
        type: AUTH_STATE_CHANGE_MESSAGE_TYPE,
        session: null,
        source_url: location.href,
      });
    }
    return;
  }

  publishSessionToExtension(tokenData);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    syncSessionToExtension({ allowClear: false });
  });
} else {
  syncSessionToExtension({ allowClear: false });
}

window.addEventListener("storage", (event) => {
  if (!event.key || !SUPABASE_AUTH_KEY_PATTERN.test(event.key)) return;
  // localStorage removals are explicit sign-out signals for legacy storage.
  syncSessionToExtension({ allowClear: true });
});

window.addEventListener(AUTH_STATE_CHANGE_EVENT, (event) => {
  const detail = event?.detail && typeof event.detail === "object" ? event.detail : null;
  const bridgeSession =
    detail?.session && typeof detail.session === "object"
      ? {
          access_token: detail.session.access_token,
          refresh_token: detail.session.refresh_token,
        }
      : null;

  const hasValidSession =
    bridgeSession &&
    typeof bridgeSession.access_token === "string" &&
    bridgeSession.access_token.trim().length > 0 &&
    typeof bridgeSession.refresh_token === "string" &&
    bridgeSession.refresh_token.trim().length > 0;

  safeSendMessage({
    type: AUTH_STATE_CHANGE_MESSAGE_TYPE,
    session: hasValidSession ? bridgeSession : null,
    source_url: location.href,
    source_event: detail?.event,
  });
});

const runtime = getRuntimeSafe();
if (runtime?.onMessage?.addListener) {
  try {
    runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== "GET_AUTH_STATE") return false;
      const tokenData = findSupabaseAuthToken();
      if (!tokenData) {
        sendResponse({ ok: true, session: null, source_url: location.href });
        return false;
      }
      sendResponse({
        ok: true,
        session: {
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token,
        },
        storage_key: tokenData.storage_key,
        source_url: location.href,
      });
      return false;
    });
  } catch (error) {
    if (isContextInvalidatedMessage(error?.message)) {
      logContextInvalidatedNotice();
    } else {
      console.error("[Evitrace] Safe send message exception:", error);
    }
  }
}

window.addEventListener(
  "error",
  (event) => {
    const message = event?.error?.message ?? event?.message;
    if (!isContextInvalidatedMessage(message)) return;
    logContextInvalidatedNotice();
    event.preventDefault();
  },
  true,
);

window.addEventListener("unhandledrejection", (event) => {
  const reason = event?.reason;
  const message =
    typeof reason === "string"
      ? reason
      : reason && typeof reason === "object"
        ? reason.message
        : "";
  if (!isContextInvalidatedMessage(message)) return;
  logContextInvalidatedNotice();
  event.preventDefault();
});
