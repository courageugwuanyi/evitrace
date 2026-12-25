import { Check } from "@phosphor-icons/react";
import { AuthFrame } from "@/features/home/auth/auth-frame";
import { SiteButton } from "@/features/marketing/site-shell";

type TeamPilotScreenProps = {
  onCreateAccount: () => void;
  onSignIn: () => void;
  onBack: () => void;
};

const INCLUDED = [
  "Engineers save work against your skills list",
  "You see clear examples in 1:1s and at review time",
  "Your team's data stays in your team's workspace",
  "Browser extension and setup help from the founder",
];

/** Manager door. Kept apart from the ordinary "Welcome back" sign-in. */
export const TeamPilotScreen = ({ onCreateAccount, onSignIn, onBack }: TeamPilotScreenProps) => (
  <AuthFrame
    title="Request a team pilot"
    intro="For engineering managers who want to see progress across a team."
    onHome={onBack}
    wide
  >
    <div className="flex items-baseline gap-3 border-y border-[var(--s-line)] py-5">
      <span className="site-display text-[2.5rem]">$12</span>
      <span className="text-sm text-[var(--s-mute)]">
        Per person each month, planned price for three months. Nothing is charged today.
      </span>
    </div>
    <ul className="mt-6 space-y-3 text-[15px] text-[var(--s-body)]">
      {INCLUDED.map((line) => (
        <li key={line} className="flex gap-3">
          <Check size={17} className="mt-0.5 shrink-0 text-[var(--s-ink)]" />
          {line}
        </li>
      ))}
    </ul>
    <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
      <SiteButton onClick={onCreateAccount} className="flex-1">
        Create an account
      </SiteButton>
      <SiteButton variant="secondary" onClick={onSignIn} className="flex-1">
        Sign in
      </SiteButton>
    </div>
    <p className="mt-4 text-[13px] leading-relaxed text-[var(--s-mute)]">
      We need a verified email so we can reply. The short request form opens after you sign in.
    </p>
  </AuthFrame>
);
