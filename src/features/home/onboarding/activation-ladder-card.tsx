import React, { useState } from "react";
import { applyStarterFramework } from "@/lib/api/starter-framework";
import { getStarterFramework } from "@/features/home/onboarding/starter-frameworks";
import { C, Card, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";

/**
 * First-session activation card: one-click starter skills list + capture CTA.
 * The starter matches the career step the user picked during onboarding
 * (role_intent), so the copy and applied framework stay consistent.
 */
export function ActivationLadderCard({
  userId,
  roleIntent,
  onFrameworkApplied,
  onCapture,
  hasFramework,
}: {
  userId: string;
  roleIntent?: string | null;
  onFrameworkApplied: () => void;
  onCapture: () => void;
  hasFramework: boolean;
}) {
  const [applying, setApplying] = useState(false);
  const starter = getStarterFramework(roleIntent);

  async function handleStarter() {
    setApplying(true);
    try {
      const id = await applyStarterFramework(userId, roleIntent);
      if (id) onFrameworkApplied();
    } finally {
      setApplying(false);
    }
  }

  return (
    <Card
      className="p-5 border"
      style={{ borderColor: C.primary, background: "var(--ev-accent-soft)" }}
    >
      <div className="text-sm font-bold" style={{ color: C.navy }}>
        Get started in two steps
      </div>
      <p className="text-xs mt-1.5 leading-relaxed" style={{ color: C.slate }}>
        {starter.cardBlurb}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {!hasFramework ? (
          <PrimaryBtn
            type="button"
            disabled={applying}
            onClick={() => void handleStarter()}
            className="justify-center"
          >
            {applying ? "Applying..." : starter.applyLabel}
          </PrimaryBtn>
        ) : (
          <PrimaryBtn type="button" onClick={onCapture} className="justify-center">
            Save my first proof
          </PrimaryBtn>
        )}
        {hasFramework ? (
          <GhostBtn type="button" onClick={() => void handleStarter()} disabled={applying}>
            {applying ? "Applying..." : starter.switchLabel}
          </GhostBtn>
        ) : (
          <GhostBtn type="button" onClick={onCapture} disabled={!hasFramework}>
            Save proof
          </GhostBtn>
        )}
      </div>
      <p className="text-[11px] mt-3" style={{ color: C.subtle }}>
        Change skills anytime in Settings → Competency Framework.
      </p>
    </Card>
  );
}
