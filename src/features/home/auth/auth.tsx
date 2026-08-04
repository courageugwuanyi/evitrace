import React, { useEffect, useLayoutEffect, useState } from "react";
import { CheckCircle, AlertCircle, Mail, LogIn, KeyRound, User, Building2 } from "lucide-react";
import {
  GoogleBrandIcon,
  MicrosoftBrandIcon,
} from "@/features/marketing/brand-tool-icons";
import { AuthProvider, useAuth, isProfileComplete } from "@/lib/auth";
import type { AuthUser } from "@/lib/api/mappers";
import { supabase } from "@/lib/supabase";
import { FrameworkProvider } from "@/context/FrameworkContext";
import {
  C,
  BrandMark,
  Card,
  Input,
  PasswordInput,
  PrimaryBtn,
  Field,
} from "@/features/home/shared/ui-kit";
import { preferManagerWorkspaceSession } from "@/features/home/context/WorkspaceContext";
import {
  MANAGER_ONBOARDING_CONTEXT_KEY,
  PENDING_INVITE_CODE_KEY,
  PENDING_WORKSPACE_INVITE_HASH_KEY,
  POST_AUTH_REDIRECT_KEY,
} from "@/features/home/shared/constants";
import { LandingPage } from "@/features/marketing/landing-page";
import { TeamPilotScreen } from "@/features/marketing/team-pilot-screen";
import { track } from "@/lib/analytics/track";
import {
  needsPathChips,
  PathChipsOnboarding,
  rememberWedgePreselect,
} from "@/features/home/onboarding/path-chips-onboarding";
import { PaidBetaInterestForm } from "@/features/marketing/paid-beta-form";

function hasPendingWorkspaceInviteHash(): boolean {
  if (typeof window === "undefined") return false;
  const value = window.localStorage.getItem(PENDING_WORKSPACE_INVITE_HASH_KEY);
  return Boolean(value && value.trim().length > 0);
}

function isManagerOnboardingContext(): boolean {
  // Guard against server-side rendering, where `sessionStorage` is undefined.
  if (typeof window === "undefined") return false;
  return (
    hasPendingWorkspaceInviteHash() ||
    Boolean(sessionStorage.getItem(PENDING_INVITE_CODE_KEY)) ||
    sessionStorage.getItem(MANAGER_ONBOARDING_CONTEXT_KEY) === "1"
  );
}

// useLayoutEffect runs before the browser paints (so we can suppress the landing
// flash for returning users), but it must fall back to useEffect on the server
// to avoid React's SSR warning.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Synchronously (client-only) detects whether a Supabase session is already
 * stored, so a returning signed-in user is not shown the marketing landing while
 * the async session check resolves. The web app persists the session in cookies
 * (@supabase/ssr); the extension uses localStorage. This is a best-effort hint,
 * not an auth decision — the real check still runs in AuthProvider.
 */
function hasStoredSupabaseSession(): boolean {
  const authTokenPattern = /^sb-.*-auth-token/;
  if (typeof document !== "undefined") {
    try {
      const hasCookie = document.cookie.split("; ").some((entry) => {
        const [name, ...rest] = entry.split("=");
        return authTokenPattern.test(name ?? "") && rest.join("=").length > 0;
      });
      if (hasCookie) return true;
    } catch {
      /* ignore */
    }
  }
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const storageKey = window.localStorage.key(i);
        if (!storageKey) continue;
        const isAuthKey =
          authTokenPattern.test(storageKey) || storageKey === "evitrace-extension-auth";
        if (isAuthKey && window.localStorage.getItem(storageKey)) return true;
      }
    } catch {
      /* ignore */
    }
  }
  return false;
}

function isSafeAppReturnPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (path === "/" || path.startsWith("/?")) return false;
  const pathname = path.split(/[?#]/)[0] ?? "";
  if (pathname === "/privacy" || pathname === "/terms" || pathname === "/invite") return false;
  return true;
}

function readPostAuthRedirect(): string | null {
  if (typeof window === "undefined") return null;
  const value = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY)?.trim() ?? "";
  if (!value || !isSafeAppReturnPath(value)) return null;
  return value;
}

function clearPostAuthRedirect() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
}

function rememberPostAuthRedirect(pathWithSearch: string) {
  if (!isSafeAppReturnPath(pathWithSearch)) return;
  sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, pathWithSearch);
}

function shouldOpenSignInDirectly(): boolean {
  if (typeof window === "undefined") return false;
  if (hasPendingWorkspaceInviteHash()) return true;
  if (readPostAuthRedirect()) return true;
  const authParam = new URLSearchParams(window.location.search).get("auth");
  return authParam === "signin" || authParam === "login";
}

function redirectAfterAuthSuccess() {
  if (hasPendingWorkspaceInviteHash() || sessionStorage.getItem(MANAGER_ONBOARDING_CONTEXT_KEY) === "1") {
    preferManagerWorkspaceSession();
    window.sessionStorage.setItem(MANAGER_ONBOARDING_CONTEXT_KEY, "1");
    window.location.href = "/";
    return;
  }
  const pendingInvite = sessionStorage.getItem(PENDING_INVITE_CODE_KEY);
  if (pendingInvite) {
    sessionStorage.removeItem(PENDING_INVITE_CODE_KEY);
    preferManagerWorkspaceSession();
    window.sessionStorage.setItem(MANAGER_ONBOARDING_CONTEXT_KEY, "1");
    window.location.href = `/invite?code=${encodeURIComponent(pendingInvite)}`;
    return;
  }
  const returnTo = readPostAuthRedirect();
  clearPostAuthRedirect();
  window.location.href = returnTo ?? "/";
}

function SsoButton({ provider }: { provider: "Google" | "Microsoft" }) {
  const { signInWithGoogle, signInWithMicrosoft } = useAuth();
  return (
    <button
      type="button"
      onClick={() => (provider === "Google" ? signInWithGoogle() : signInWithMicrosoft())}
      className="w-full h-10 px-3 rounded border flex items-center justify-center gap-2 text-sm font-semibold hover:bg-[#F4F5F7] transition-colors"
      style={{ borderColor: C.border, color: C.navy, background: "#fff" }}
    >
      {provider === "Google" ? <GoogleBrandIcon size={18} /> : <MicrosoftBrandIcon size={18} />}
      Continue with {provider}
    </button>
  );
}

function SigninForm({
  onSwitch,
  notice,
}: {
  onSwitch: () => void;
  notice?: string | null;
}) {
  const { requestMagicLink } = useAuth();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!email.trim()) {
      setErr("Enter your work email to continue.");
      return;
    }
    setSubmitting(true);
    try {
      void track("signup_started", { path: "signin_magic_link" });
      const ok = await requestMagicLink(email, "signin");
      if (!ok) {
        setErr("Could not send a sign-in link. Try again or use Google / Microsoft.");
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-7">
      <div className="text-xl font-bold" style={{ color: C.navy }}>
        Welcome back
      </div>
      <div className="text-xs mt-1" style={{ color: C.subtle }}>
        Sign in with Google, Microsoft, or a sign-in link to your email.
      </div>
      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
          style={{ borderColor: "#ABF5D1", background: "#E3FCEF", color: "#006644" }}
        >
          <CheckCircle size={14} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      <div className="mt-5 space-y-2">
        <SsoButton provider="Google" />
        <SsoButton provider="Microsoft" />
      </div>
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px" style={{ background: C.border }} />
        <span className="text-[11px] uppercase tracking-wider" style={{ color: C.subtle }}>
          or email sign-in link
        </span>
        <div className="flex-1 h-px" style={{ background: C.border }} />
      </div>
      {sent ? (
        <div className="space-y-3">
          <div
            className="rounded-md border px-3 py-3 text-sm"
            style={{ borderColor: "#57D9A3", background: "#E3FCEF", color: "#006644" }}
          >
            Link sent to <strong>{email.trim()}</strong>. Open it on this device. If it expired,
            request a new one below.
          </div>
          <button
            type="button"
            className="text-xs font-semibold"
            style={{ color: C.primary }}
            onClick={() => {
              setSent(false);
              setErr(null);
            }}
          >
            Resend or use a different email
          </button>
          <div className="text-xs" style={{ color: C.subtle }}>
            Prefer SSO? Use Google or Microsoft above.
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {err ? (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
              style={{ borderColor: "#F5BCB1", background: "#FFEBE6", color: "#BF2600" }}
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </div>
          ) : null}
          <Field label="Work email" required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              icon={<Mail size={14} />}
              autoComplete="email"
            />
          </Field>
          <PrimaryBtn type="submit" className="w-full justify-center mt-2" disabled={submitting}>
            <LogIn size={14} />
            {submitting ? "Sending..." : "Email me a sign-in link"}
          </PrimaryBtn>
        </form>
      )}
      <div className="text-xs text-center mt-4" style={{ color: C.subtle }}>
        New to Evitrace?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="font-semibold"
          style={{ color: C.primary }}
        >
          Create an account
        </button>
      </div>
    </Card>
  );
}

function SignupForm({ onSwitch }: { onSwitch: (notice?: string) => void }) {
  const { requestMagicLink } = useAuth();
  const isManagerOnboarding = isManagerOnboardingContext();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!fullName.trim() || !email.trim()) {
      setErr("Enter your name and work email to continue.");
      return;
    }
    setSubmitting(true);
    try {
      void track("signup_started", { path: "signup_magic_link" });
      // Stash name for profile seed after sign-in link callback
      try {
        window.sessionStorage.setItem("evitrace_pending_full_name", fullName.trim());
      } catch {
        /* ignore */
      }
      const ok = await requestMagicLink(email, "signup");
      if (!ok) {
        setErr("Could not send a sign-in link. Try Google / Microsoft, or resend.");
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-7 sm:p-8">
      <div className="text-xl font-bold" style={{ color: C.navy }}>
        {isManagerOnboarding ? "Join as manager" : "Create your account"}
      </div>
      <div className="text-xs mt-1" style={{ color: C.subtle }}>
        Continue with Google or Microsoft, or get a sign-in link by email. No password to remember.
        We verify your email so paid-beta and invites stay real.
      </div>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <SsoButton provider="Google" />
        <SsoButton provider="Microsoft" />
      </div>
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px" style={{ background: C.border }} />
        <span className="text-[11px] uppercase tracking-wider" style={{ color: C.subtle }}>
          or email sign-in link
        </span>
        <div className="flex-1 h-px" style={{ background: C.border }} />
      </div>
      {sent ? (
        <div className="space-y-3">
          <div
            className="rounded-md border px-3 py-3 text-sm"
            style={{ borderColor: "#57D9A3", background: "#E3FCEF", color: "#006644" }}
          >
            Check <strong>{email.trim()}</strong> for your link. After you open it, we&apos;ll ask
            which level path you&apos;re on.
          </div>
          <button
            type="button"
            className="text-xs font-semibold"
            style={{ color: C.primary }}
            onClick={() => {
              setSent(false);
              setErr(null);
            }}
          >
            Resend or use a different email
          </button>
          <div className="text-xs" style={{ color: C.subtle }}>
            Link expired or filtered? Resend, or use Google / Microsoft instead.
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {err ? (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
              style={{ borderColor: "#F5BCB1", background: "#FFEBE6", color: "#BF2600" }}
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </div>
          ) : null}
          <Field label="Full name" required>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Mills"
              icon={<User size={14} />}
            />
          </Field>
          <Field label="Work email" required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              icon={<Mail size={14} />}
              autoComplete="email"
            />
          </Field>
          <PrimaryBtn type="submit" className="w-full justify-center" disabled={submitting}>
            {submitting ? "Sending..." : "Email me a sign-in link"}
          </PrimaryBtn>
        </form>
      )}
      <div className="text-xs text-center mt-5" style={{ color: C.subtle }}>
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => onSwitch()}
          className="font-semibold"
          style={{ color: C.primary }}
        >
          Sign in
        </button>
      </div>
    </Card>
  );
}

function ProfileOnboardingForm({
  managerOnboarding,
  onComplete,
}: {
  managerOnboarding: boolean;
  onComplete?: () => void;
}) {
  const { user, completeProfile } = useAuth();
  const [currentLevel, setCurrentLevel] = useState(user?.currentLevel ?? "");
  const [targetLevel, setTargetLevel] = useState(user?.targetLevel ?? "");
  const [team, setTeam] = useState(user?.team ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    const required = managerOnboarding
      ? { currentLevel }
      : { currentLevel, targetLevel, team };

    for (const value of Object.values(required)) {
      if (!String(value).trim()) {
        setErr("Please complete all required fields marked with *.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const ok = await completeProfile(
        managerOnboarding
          ? {
              currentLevel: currentLevel.trim(),
              ...(targetLevel.trim() ? { targetLevel: targetLevel.trim() } : {}),
            }
          : {
              currentLevel: currentLevel.trim(),
              targetLevel: targetLevel.trim(),
              team: team.trim(),
            },
      );
      if (!ok) {
        setErr("Something went wrong while saving your profile. Please try again.");
        return;
      }
      onComplete?.();
    } catch {
      setErr("Something went wrong while saving your profile. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: C.bg, color: C.navy, fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-center gap-2 mb-6">
          <BrandMark size={36} />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
              Evitrace
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: C.subtle }}>
              Performance Intelligence
            </div>
          </div>
        </div>
        <Card className="p-7 sm:p-8">
          <div className="text-xl font-bold" style={{ color: C.navy }}>
            {managerOnboarding ? "Complete Your Manager Profile" : "Complete your profile"}
          </div>
          <div className="text-xs mt-1" style={{ color: C.subtle }}>
            {managerOnboarding ? (
              "Set your professional title to connect with your engineer's workspace metrics."
            ) : (
              <>
                Google and Microsoft sign-in do not share your role details. Fields marked{" "}
                <span style={{ color: "#DE350B" }}>*</span> are required to use Evitrace.
              </>
            )}
          </div>
          <form onSubmit={submit} className="space-y-6 mt-6">
            {err && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
                style={{ borderColor: "#F5BCB1", background: "#FFEBE6", color: "#BF2600" }}
              >
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            )}
            {managerOnboarding ? (
              <section>
                <div
                  className="text-[11px] font-bold uppercase tracking-wider mb-3"
                  style={{ color: C.subtle }}
                >
                  Manager Profile
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Corporate title"
                    required
                    hint='For example: "Engineering Manager", "Director of Engineering", or "VP of Engineering".'
                  >
                    <Input
                      value={currentLevel}
                      onChange={(e) => setCurrentLevel(e.target.value)}
                      placeholder="Engineering Manager"
                    />
                  </Field>
                  <Field label="Management track level" optional>
                    <Input
                      value={targetLevel}
                      onChange={(e) => setTargetLevel(e.target.value)}
                      placeholder="M2 (optional)"
                    />
                  </Field>
                </div>
              </section>
            ) : (
              <section>
                <div
                  className="text-[11px] font-bold uppercase tracking-wider mb-3"
                  style={{ color: C.subtle }}
                >
                  Role & Levels
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Current Job Title / Level"
                    required
                    hint="Your current role or title in your organization."
                  >
                    <Input
                      value={currentLevel}
                      onChange={(e) => setCurrentLevel(e.target.value)}
                      placeholder="Associate Software Engineer"
                    />
                  </Field>
                  <Field label="Target level" required hint="The next level you're aiming for.">
                    <Input
                      value={targetLevel}
                      onChange={(e) => setTargetLevel(e.target.value)}
                      placeholder="Staff Engineer"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Business unit / Team" required>
                      <Input
                        value={team}
                        onChange={(e) => setTeam(e.target.value)}
                        placeholder="Payments Platform"
                        icon={<Building2 size={14} />}
                      />
                    </Field>
                  </div>
                </div>
              </section>
            )}
            <PrimaryBtn type="submit" className="w-full justify-center" disabled={submitting}>
              {managerOnboarding ? "Complete Setup & Launch Workspace" : "Continue to Evitrace"}
            </PrimaryBtn>
          </form>
        </Card>
      </div>
    </div>
  );
}

function AuthScreens() {
  const [showLanding, setShowLanding] = useState(() => !shouldOpenSignInDirectly());
  const [showTeamPilot, setShowTeamPilot] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">(() =>
    hasPendingWorkspaceInviteHash() ? "signup" : "signin",
  );
  const [signinNotice, setSigninNotice] = useState<string | null>(null);

  function markPilotIntent() {
    try {
      window.sessionStorage.setItem("evitrace_open_paid_beta", "1");
    } catch {
      /* ignore */
    }
  }

  if (showLanding) {
    return (
      <LandingPage
        onLogin={() => {
          setMode("signin");
          setShowLanding(false);
        }}
        onGetStarted={() => {
          rememberWedgePreselect();
          void track("primary_cta_clicked", { cta_id: "start_tracing_free" });
          setMode("signup");
          setShowLanding(false);
        }}
        onRequestPaidBeta={() => {
          void track("primary_cta_clicked", { cta_id: "request_team_pilot" });
          setShowLanding(false);
          setShowTeamPilot(true);
        }}
      />
    );
  }

  if (showTeamPilot) {
    return (
      <TeamPilotScreen
        onBack={() => {
          setShowTeamPilot(false);
          setShowLanding(true);
        }}
        onCreateAccount={() => {
          markPilotIntent();
          setShowTeamPilot(false);
          setMode("signup");
          setSigninNotice(null);
        }}
        onSignIn={() => {
          markPilotIntent();
          setShowTeamPilot(false);
          setMode("signin");
          setSigninNotice(
            "Sign in with a verified email to finish your team pilot request ($12/user/mo provisional).",
          );
        }}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: C.bg, color: C.navy, fontFamily: '"IBM Plex Sans", "Segoe UI", sans-serif' }}
    >
      <div className={`w-full ${mode === "signup" ? "max-w-lg" : "max-w-md"}`}>
        <div className="flex items-center justify-center gap-2 mb-6">
          <BrandMark size={36} />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
              Evitrace
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: C.subtle }}>
              Save · Match · Confirm
            </div>
          </div>
        </div>
        {mode === "signin" ? (
          <SigninForm
            notice={signinNotice}
            onSwitch={() => {
              setSigninNotice(null);
              setMode("signup");
            }}
          />
        ) : (
          <SignupForm
            onSwitch={(notice) => {
              setSigninNotice(notice ?? null);
              setMode("signin");
            }}
          />
        )}
      </div>
    </div>
  );
}

/** Completes an email recovery-link session (legacy password accounts). */
function PasswordRecoveryForm() {
  const { completePasswordRecovery, clearPasswordRecovery, signout } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!password || !confirmPassword) {
      setErr("Enter and confirm your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const ok = await completePasswordRecovery(password);
      if (ok) {
        redirectAfterAuthSuccess();
      }
    } catch {
      setErr("Unable to reset your password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: C.bg, color: C.navy, fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <BrandMark size={36} />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
              Evitrace
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: C.subtle }}>
              Save · Match · Confirm
            </div>
          </div>
        </div>
        <Card className="p-7">
          <div className="text-xl font-bold" style={{ color: C.navy }}>
            Choose a new password
          </div>
          <div className="text-xs mt-1" style={{ color: C.subtle }}>
            After this you can keep using a sign-in link or SSO. Password remains available for this
            account if you set one.
          </div>
          <form onSubmit={submit} className="space-y-4 mt-5">
            {err && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
                style={{ borderColor: "#F5BCB1", background: "#FFEBE6", color: "#BF2600" }}
              >
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            )}
            <Field label="New password" required hint="At least 8 characters.">
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                autoComplete="new-password"
                icon={<KeyRound size={14} />}
              />
            </Field>
            <Field label="Confirm password" required>
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                autoComplete="new-password"
                icon={<KeyRound size={14} />}
              />
            </Field>
            <PrimaryBtn type="submit" className="w-full justify-center" disabled={submitting}>
              {submitting ? "Saving..." : "Save password"}
            </PrimaryBtn>
          </form>
          <div className="text-xs text-center mt-4" style={{ color: C.subtle }}>
            <button
              type="button"
              onClick={() => {
                clearPasswordRecovery();
                void signout();
              }}
              className="font-semibold"
              style={{ color: C.primary }}
            >
              Cancel and sign out
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AppGate({
  EvitraceApp,
  landingWhileLoading = false,
  initialHasSession = false,
}: {
  EvitraceApp: React.ComponentType;
  landingWhileLoading?: boolean;
  initialHasSession?: boolean;
}) {
  const { user, userId, loading, passwordRecoveryPending } = useAuth();
  // Seeded from the server's session-cookie hint so the server and the first
  // client render agree (no hydration mismatch) AND the server never emits the
  // landing markup for a signed-in request (no flash on refresh). The layout
  // effect re-confirms on the client to cover client-side navigations.
  const [hasStoredSession, setHasStoredSession] = useState(initialHasSession);
  useIsomorphicLayoutEffect(() => {
    if (hasStoredSupabaseSession()) setHasStoredSession(true);
  }, []);
  const managerOnboarding = isManagerOnboardingContext();
  const profileComplete = user ? isProfileComplete(user, { managerOnboarding }) : false;
  const isProtectedDeepLink =
    typeof window !== "undefined" &&
    window.location.pathname !== "/" &&
    !window.location.pathname.startsWith("/privacy") &&
    !window.location.pathname.startsWith("/terms") &&
    !window.location.pathname.startsWith("/invite");

  useEffect(() => {
    if (loading || user || passwordRecoveryPending) return;
    if (!isProtectedDeepLink) return;
    const returnTo = `${window.location.pathname}${window.location.search}`;
    rememberPostAuthRedirect(returnTo);
    window.location.replace("/?auth=signin");
  }, [isProtectedDeepLink, loading, passwordRecoveryPending, user]);

  useEffect(() => {
    if (!user || !profileComplete || passwordRecoveryPending) return;
    if (hasPendingWorkspaceInviteHash()) return;
    const pendingInvite = sessionStorage.getItem(PENDING_INVITE_CODE_KEY);
    if (pendingInvite) {
      sessionStorage.removeItem(PENDING_INVITE_CODE_KEY);
      window.location.href = `/invite?code=${encodeURIComponent(pendingInvite)}`;
      return;
    }
    const returnTo = readPostAuthRedirect();
    if (!returnTo) return;
    clearPostAuthRedirect();
    if (returnTo !== `${window.location.pathname}${window.location.search}`) {
      window.location.href = returnTo;
    }
  }, [user, profileComplete, passwordRecoveryPending]);

  if (loading) {
    // On the public homepage, render the marketing landing during the initial
    // session check so its content is present in server-rendered HTML for search
    // engines and social crawlers. Other routes stay blank while loading to avoid
    // flashing marketing content over protected deep links (they redirect to
    // sign-in once loading resolves).
    //
    // If a stored session is detected (returning signed-in user), stay blank
    // instead of showing the landing, so refreshing "/" goes straight to the
    // dashboard with no landing flash. Crawlers and logged-out visitors have no
    // stored session and still receive the full landing.
    return landingWhileLoading && !hasStoredSession ? <AuthScreens /> : null;
  }
  if (passwordRecoveryPending) return <PasswordRecoveryForm />;
  if (!user) {
    // Avoid flashing the landing page on protected deep links while we redirect to sign-in.
    if (isProtectedDeepLink) return null;
    return <AuthScreens />;
  }
  // Path chips first (sets role_intent + level hints) — avoids free-text level wall (D8/D17).
  if (userId && needsPathChips(user)) {
    return (
      <PathChipsOnboarding
        userId={userId}
        managerOnboarding={managerOnboarding}
        onComplete={() => {
          window.location.href = "/";
        }}
      />
    );
  }
  if (!profileComplete) {
    return (
      <ProfileOnboardingForm
        managerOnboarding={managerOnboarding}
        onComplete={() => {
          if (managerOnboarding) redirectAfterAuthSuccess();
        }}
      />
    );
  }
  return (
    <>
      <EvitraceApp />
      <PaidBetaGate />
    </>
  );
}

function PaidBetaGate() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
      if (window.sessionStorage.getItem("evitrace_open_paid_beta") === "1") {
        window.sessionStorage.removeItem("evitrace_open_paid_beta");
        setOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, [user]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      style={{ background: "rgba(9, 30, 66, 0.54)" }}
    >
      <PaidBetaInterestForm
        onClose={() => setOpen(false)}
        onNeedSignIn={() => setOpen(false)}
      />
    </div>
  );
}

export function HomeAuthApp({
  EvitraceApp,
  landingWhileLoading = false,
  initialHasSession = false,
}: {
  EvitraceApp: React.ComponentType;
  landingWhileLoading?: boolean;
  initialHasSession?: boolean;
}) {
  return (
    <AuthProvider>
      <FrameworkProvider>
        <AppGate
          EvitraceApp={EvitraceApp}
          landingWhileLoading={landingWhileLoading}
          initialHasSession={initialHasSession}
        />
      </FrameworkProvider>
    </AuthProvider>
  );
}
