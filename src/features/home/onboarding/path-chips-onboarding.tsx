import React, { useState } from "react";
import { toast } from "sonner";
import { getPathChip, PATH_CHIPS, type PathChipId } from "@/features/home/onboarding/path-chips-data";
import { C, Card, PrimaryBtn } from "@/features/home/shared/ui-kit";
import { track } from "@/lib/analytics/track";
import { useAuth } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";

const WEDGE_PRESELECT_KEY = "evitrace_wedge_preselect";

export function rememberWedgePreselect(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(WEDGE_PRESELECT_KEY, "junior_to_mid");
  } catch {
    /* ignore */
  }
}

function readWedgePreselect(): PathChipId | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(WEDGE_PRESELECT_KEY);
    window.sessionStorage.removeItem(WEDGE_PRESELECT_KEY);
    return value === "junior_to_mid" ? "junior_to_mid" : null;
  } catch {
    return null;
  }
}

/**
 * Required once before main app (D17). Emits signup_completed with role_intent.
 * "Not sure yet" saves other so cohort stays non-null.
 */
export function PathChipsOnboarding({
  userId,
  onComplete,
  managerOnboarding = false,
}: {
  userId: string;
  onComplete: () => void;
  managerOnboarding?: boolean;
}) {
  const { user, completeProfile } = useAuth();
  const [selected, setSelected] = useState<PathChipId | null>(() =>
    managerOnboarding ? "manager" : readWedgePreselect(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function persistIntent(intent: PathChipId, opts?: { skipped?: boolean }) {
    setSubmitting(true);
    setErr(null);
    const chip = getPathChip(intent);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          role_intent: intent,
          current_level: user?.currentLevel?.trim() || chip.currentLevel,
          target_level: user?.targetLevel?.trim() || chip.targetLevel,
          job_title: user?.jobTitle?.trim() || user?.currentLevel?.trim() || chip.currentLevel,
          ...(user?.team?.trim() ? {} : { team: user?.team?.trim() || "Engineering" }),
        })
        .eq("id", userId);

      if (error) {
        setErr(getSafeErrorMessage(error, "Couldn't save your path. Try again."));
        return;
      }

      // Ensure profile completeness fields exist for SSO users who skipped title form.
      if (!user?.currentLevel?.trim() || !user?.targetLevel?.trim() || !user?.team?.trim()) {
        const ok = await completeProfile({
          currentLevel: user?.currentLevel?.trim() || chip.currentLevel,
          targetLevel: user?.targetLevel?.trim() || chip.targetLevel,
          team: user?.team?.trim() || "Engineering",
          ...(user?.fullName?.trim() ? { fullName: user.fullName.trim() } : {}),
        });
        if (!ok) {
          setErr("Couldn't finish profile setup. Try again.");
          return;
        }
      }

      await track(
        "signup_completed",
        {
          role_intent: intent,
          source: opts?.skipped ? "path_chips_skip" : "path_chips",
        },
        { userId },
      );

      if (opts?.skipped) {
        toast.message("Path saved as not sure yet. You can update it anytime in Settings.");
      }

      onComplete();
    } catch {
      setErr("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleContinue() {
    if (!selected) {
      setErr("Pick the option that best matches where you want to go.");
      return;
    }
    await persistIntent(selected);
  }

  async function handleDismiss() {
    await persistIntent("other", { skipped: true });
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: C.bg, color: C.navy, fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <Card className="w-full max-w-xl p-7 sm:p-8">
        <div className="text-xl font-bold" style={{ color: C.navy }}>
          What is your next career step?
        </div>
        <p className="text-sm mt-2 leading-relaxed" style={{ color: C.slate }}>
          Pick the option that fits best. We use it to suggest a starting list of skills to track.
          You can change this anytime in Settings.
        </p>

        <div className="mt-6 space-y-2">
          {PATH_CHIPS.map((chip) => {
            const active = selected === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelected(chip.id)}
                className="w-full text-left rounded-lg border px-4 py-3 transition-colors"
                style={{
                  borderColor: active ? C.primary : C.border,
                  background: active ? C.primarySoft : "#fff",
                }}
              >
                <div className="text-sm font-semibold" style={{ color: C.navy }}>
                  {chip.label}
                </div>
                <div className="text-xs mt-1 leading-relaxed" style={{ color: C.subtle }}>
                  {chip.examples}
                </div>
              </button>
            );
          })}
        </div>

        {err ? (
          <div
            role="alert"
            className="mt-4 rounded-md border px-3 py-2 text-xs"
            style={{ borderColor: "#F5BCB1", background: "#FFEBE6", color: "#BF2600" }}
          >
            {err}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
          <PrimaryBtn
            type="button"
            className="w-full sm:flex-1 justify-center"
            disabled={submitting}
            onClick={() => void handleContinue()}
          >
            {submitting ? "Saving..." : "Continue"}
          </PrimaryBtn>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDismiss()}
            className="text-xs font-semibold py-2"
            style={{ color: C.subtle }}
          >
            Not sure yet
          </button>
        </div>
        <p className="text-[11px] mt-2 leading-relaxed" style={{ color: C.subtle }}>
          Not sure yet still lets you into the app. We save your path as open, and you can set it
          later in Settings.
        </p>
      </Card>
    </div>
  );
}

export function needsPathChips(user: { roleIntent?: string | null } | null): boolean {
  return !user?.roleIntent?.trim();
}

/** Convenience for toast after unexpected path-chip skip failures. */
export function notifyPathChipError(message: string) {
  toast.error(message);
}
