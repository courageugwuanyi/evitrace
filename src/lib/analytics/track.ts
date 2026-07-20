import { supabase } from "@/lib/supabase";
import {
  ANON_ALLOWED_EVENTS,
  isProductEventName,
  type ProductEventName,
} from "@/lib/analytics/events";
import { getOrCreateAnonId } from "@/lib/analytics/anon-id";

export type TrackProps = Record<string, string | number | boolean | null | undefined>;

let dropCount = 0;

/** Founder-visible drop counter for fail-open analytics (D10). */
export function getTrackDropCount(): number {
  return dropCount;
}

/**
 * Fail-open product analytics. Never throws to callers.
 * Authenticated inserts require user_id; pre-auth uses anon_id + allowlist.
 */
export async function track(
  event: ProductEventName | string,
  props: TrackProps = {},
  options?: { userId?: string | null },
): Promise<boolean> {
  if (!isProductEventName(event)) {
    console.warn("[analytics] rejected unknown event", event);
    dropCount += 1;
    return false;
  }

  const anonId = getOrCreateAnonId();
  let userId = options?.userId ?? null;

  if (!userId) {
    try {
      const { data } = await supabase.auth.getSession();
      userId = data.session?.user?.id ?? null;
    } catch {
      userId = null;
    }
  }

  if (!userId) {
    if (!anonId || !ANON_ALLOWED_EVENTS.has(event)) {
      console.warn("[analytics] anon track blocked", { event, hasAnon: Boolean(anonId) });
      dropCount += 1;
      return false;
    }
  }

  const cleanProps: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    cleanProps[key] = value;
  }

  try {
    const { error } = await supabase.from("product_events").insert({
      event,
      anon_id: anonId,
      user_id: userId,
      props: cleanProps,
    });

    if (error) {
      console.error("[analytics] track failed", { event, message: error.message });
      dropCount += 1;
      return false;
    }
    return true;
  } catch (error) {
    console.error("[analytics] track threw", { event, error });
    dropCount += 1;
    return false;
  }
}
