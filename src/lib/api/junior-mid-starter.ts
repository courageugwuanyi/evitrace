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
 * One-click Junior→Mid starter: insert framework, set active, emit framework_set (D7/D13).
 * Fail closed — only emits event after successful save.
 */
export async function applyJuniorMidStarter(userId: string): Promise<string | null> {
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

  const frameworkId = data.id as string;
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
