import { createServerFn } from "@tanstack/react-start";
import { getCookies } from "@tanstack/react-start/server";

const AUTH_TOKEN_COOKIE_PATTERN = /^sb-.*-auth-token/;

/**
 * Server-only hint: does the incoming request already carry a Supabase auth
 * session cookie? The web app persists the session in cookies (@supabase/ssr),
 * so this lets the server decide whether to render the public marketing landing
 * (logged-out visitors and crawlers) or a blank shell (returning signed-in
 * users) during the initial, client-side auth check.
 *
 * This is a best-effort hint used only to avoid a landing-page flash on refresh.
 * It never grants access — the real session check still runs in AuthProvider.
 * The handler body runs server-only and is tree-shaken from the client bundle.
 */
export const getServerSessionHint = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const cookies = getCookies();
    const hasSession = Object.entries(cookies ?? {}).some(
      ([name, value]) => AUTH_TOKEN_COOKIE_PATTERN.test(name) && Boolean(value),
    );
    return { hasSession };
  } catch {
    return { hasSession: false };
  }
});
