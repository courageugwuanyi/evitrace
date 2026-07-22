import { toast } from "sonner";
import { track } from "@/lib/analytics/track";
import {
  JUNIOR_MID_STARTER_DESCRIPTION,
  JUNIOR_MID_STARTER_MATRIX,
  JUNIOR_MID_STARTER_NAME,
} from "@/features/home/onboarding/junior-mid-starter";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";
import type { Json } from "@/lib/database.types";

/**
 * One-click Junior→Mid starter: activate the built-in starter framework, set active,
 * emit framework_set (D7/D13). Fail closed — only emits event after a successful save.
 *
 * The starter is a built-in (system default) framework, so this never inserts a new
 * copy: it reuses the shared built-in (or an existing user copy from older accounts)
 * to avoid creating duplicate "Mid-level engineer starter skills" entries.
 */
export async function applyJuniorMidStarter(userId: string): Promise<string | null> {
  const frameworkId = await resolveStarterFrameworkId(userId);
  if (!frameworkId) {
    toast.error("Couldn't apply starter skills. Try again.");
    return null;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ active_framework_id: frameworkId })
    .eq("id", userId);

  if (profileError) {
    toast.error(
      getSafeErrorMessage(
        profileError,
        "Framework saved but not activated. Open Settings → Competency Framework.",
      ),
    );
    return null;
  }

  await track(
    "framework_set",
    { source: "junior_mid_starter", framework_id: frameworkId },
    { userId },
  );

  toast.success("Starter skills applied. Replace with your company's list anytime.");
  return frameworkId;
}

/**
 * Find the id to activate for the mid-level starter without ever creating a duplicate:
 * 1. the shared built-in (system default) framework, then
 * 2. an existing user-owned copy (legacy accounts), then
 * 3. as a last resort, insert a single user-owned copy.
 */
async function resolveStarterFrameworkId(userId: string): Promise<string | null> {
  const { data: builtin } = await supabase
    .from("competency_frameworks")
    .select("id")
    .eq("is_system_default", true)
    .eq("name", JUNIOR_MID_STARTER_NAME)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (builtin?.id) return builtin.id as string;

  const { data: existing } = await supabase
    .from("competency_frameworks")
    .select("id")
    .eq("user_id", userId)
    .eq("name", JUNIOR_MID_STARTER_NAME)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const { data, error } = await supabase
    .from("competency_frameworks")
    .insert({
      user_id: userId,
      name: JUNIOR_MID_STARTER_NAME,
      description: JUNIOR_MID_STARTER_DESCRIPTION,
      is_system_default: false,
      matrix: JUNIOR_MID_STARTER_MATRIX as unknown as Json,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    toast.error(getSafeErrorMessage(error, "Couldn't save starter framework. Try again."));
    return null;
  }
  return data.id as string;
}
