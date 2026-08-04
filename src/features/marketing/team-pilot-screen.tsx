import { BrandMark, C, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";

const FONT_BODY = '"IBM Plex Sans", "Segoe UI", sans-serif';
const FONT_DISPLAY = '"Source Serif 4", "Iowan Old Style", Georgia, serif';

type TeamPilotScreenProps = {
  onCreateAccount: () => void;
  onSignIn: () => void;
  onBack: () => void;
};

/**
 * Dedicated manager/pilot door. Must not look like generic "Welcome back" sign-in.
 */
export function TeamPilotScreen({ onCreateAccount, onSignIn, onBack }: TeamPilotScreenProps) {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: C.bg, color: C.navy, fontFamily: FONT_BODY }}
    >
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-center gap-2 mb-8">
          <BrandMark size={36} />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
              Evitrace
            </div>
            <div className="text-[10px] font-medium" style={{ color: C.subtle }}>
              Team pilot
            </div>
          </div>
        </div>

        <div
          className="rounded-lg border bg-white p-6 sm:p-8 space-y-5"
          style={{ borderColor: C.border }}
        >
          <div>
            <h1
              className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]"
              style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
            >
              Request a team pilot
            </h1>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: C.slate }}>
              For engineering managers who want shared readiness across a team. Provisional{" "}
              <strong style={{ color: C.navy }}>$12/user/month</strong> for 3 months: full product,
              extension, and founder async onboarding. Not charged today; this is interest only.
            </p>
          </div>

          <ul className="space-y-2 text-sm" style={{ color: C.slate }}>
            {[
              "Engineers save work against your skills list",
              "Managers see clear examples in 1:1s and review season",
              "Workspace-scoped data for your team",
            ].map((line) => (
              <li key={line} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.primary }} />
                {line}
              </li>
            ))}
          </ul>

          <div
            className="rounded-md border px-3 py-3 text-xs leading-relaxed"
            style={{ borderColor: C.border, background: C.bg, color: C.slate }}
          >
            Create a free account (or sign in) with a verified email so we can follow up without spam.
            After you continue, we open the short team-pilot interest form.
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <PrimaryBtn type="button" onClick={onCreateAccount} className="flex-1 justify-center">
              Create account to request
            </PrimaryBtn>
            <GhostBtn type="button" onClick={onSignIn} className="flex-1 justify-center">
              Sign in to request
            </GhostBtn>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium transition-colors hover:text-[#0052CC]"
            style={{ color: C.subtle }}
          >
            ← Back to Evitrace
          </button>
        </div>
      </div>
    </div>
  );
}
