import React, { useEffect, useState } from "react";
import { submitPaidBetaRequest } from "@/lib/api/paid-beta";
import { useAuth } from "@/lib/auth";
import { C, Field, GhostBtn, Input, PrimaryBtn } from "@/features/home/shared/ui-kit";

export function PaidBetaInterestForm({
  onClose,
  onNeedSignIn,
}: {
  onClose: () => void;
  onNeedSignIn: () => void;
}) {
  const { user, userId } = useAuth();
  const [startDate, setStartDate] = useState("");
  const [ack, setAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!userId) onNeedSignIn();
  }, [userId, onNeedSignIn]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !user?.email) {
      onNeedSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const ok = await submitPaidBetaRequest({
        email: user.email,
        userId,
        roleIntent: (user.roleIntent as "junior_to_mid" | null) ?? null,
        startDate: startDate || null,
        statedPriceAck: ack,
      });
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  }

  if (!userId) {
    return (
      <div
        className="rounded-xl border bg-card p-6 max-w-md w-full"
        style={{ borderColor: C.border }}
      >
        <h3 className="text-lg font-bold" style={{ color: C.navy }}>
          Request team pilot
        </h3>
        <p className="text-sm mt-2" style={{ color: C.slate }}>
          Sign in with a verified email so we can follow up without spam.
        </p>
        <div className="mt-4 flex gap-2">
          <PrimaryBtn type="button" onClick={onNeedSignIn}>
            Sign in to continue
          </PrimaryBtn>
          <GhostBtn type="button" onClick={onClose}>
            Cancel
          </GhostBtn>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-xl border bg-card p-6 max-w-md w-full space-y-4"
      style={{ borderColor: C.border }}
    >
      <h3 className="text-lg font-bold" style={{ color: C.navy }}>
        Request team pilot
      </h3>
      <p className="text-sm" style={{ color: C.slate }}>
        Provisional <strong>$12/user/month</strong> for 3 months: full product + extension + founder
        async onboarding. Not charged yet; this is interest only.
      </p>
      <Field label="Verified email">
        <Input value={user?.email ?? ""} disabled readOnly />
      </Field>
      <Field label="Ideal start date" optional>
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      </Field>
      <label className="flex items-start gap-2 text-xs" style={{ color: C.slate }}>
        <input
          type="checkbox"
          checked={ack}
          onChange={(e) => setAck(e.target.checked)}
          className="mt-0.5"
        />
        I understand the provisional price is $12/mo and this is a team-pilot interest request (no
        charge today).
      </label>
      <div className="flex gap-2">
        <PrimaryBtn type="submit" disabled={submitting || !ack}>
          {submitting ? "Submitting..." : "Submit team pilot request"}
        </PrimaryBtn>
        <GhostBtn type="button" onClick={onClose}>
          Cancel
        </GhostBtn>
      </div>
    </form>
  );
}
