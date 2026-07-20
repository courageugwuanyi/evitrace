import React, { useState } from "react";
import { applyJuniorMidStarter } from "@/lib/api/junior-mid-starter";
import { C, Card, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";

/**
 * First-session activation card: one-click starter skills list + capture CTA.
 */
export function ActivationLadderCard({
  userId,
  onFrameworkApplied,
  onCapture,
  hasFramework,
}: {
  userId: string;
  onFrameworkApplied: () => void;
  onCapture: () => void;
  hasFramework: boolean;
}) {
  const [applying, setApplying] = useState(false);

  async function handleStarter() {
    setApplying(true);
    try {
      const id = await applyJuniorMidStarter(userId);
      if (id) onFrameworkApplied();
    } finally {
      setApplying(false);
    }
  }

  return (
    <Card className="p-5 border" style={{ borderColor: C.primary, background: "#F4F8FF" }}>
      <div className="text-sm font-bold" style={{ color: C.navy }}>
        Get started in two steps
      </div>
      <p className="text-xs mt-1.5 leading-relaxed" style={{ color: C.slate }}>
        First, apply a starter list of skills for growing into a mid-level engineer role (you can
        replace it with your company&apos;s list later). Then save one piece of proof from work you
        already did.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {!hasFramework ? (
          <PrimaryBtn
            type="button"
            disabled={applying}
            onClick={() => void handleStarter()}
            className="justify-center"
          >
            {applying ? "Applying..." : "Use mid-level starter skills"}
          </PrimaryBtn>
        ) : (
          <PrimaryBtn type="button" onClick={onCapture} className="justify-center">
            Save my first proof
          </PrimaryBtn>
        )}
        {hasFramework ? (
          <GhostBtn type="button" onClick={() => void handleStarter()} disabled={applying}>
            {applying ? "Applying..." : "Replace with starter skills"}
          </GhostBtn>
        ) : (
          <GhostBtn type="button" onClick={onCapture} disabled={!hasFramework}>
            Save proof
          </GhostBtn>
        )}
      </div>
      <p className="text-[11px] mt-3" style={{ color: C.subtle }}>
        Starter template. Replace with your company&apos;s skills list anytime in Settings →
        Competency Framework.
      </p>
    </Card>
  );
}
