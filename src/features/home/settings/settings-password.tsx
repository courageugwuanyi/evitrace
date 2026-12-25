import { KeyRound } from "lucide-react";
import React, { useState } from "react";
import { useAuth } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-password";
import { C, Card, Field, PasswordInput, PrimaryBtn } from "@/features/home/shared/ui-kit";

export function PasswordSettings() {
  const {
    hasPasswordLogin,
    setAccountPassword,
    changeAccountPassword,
    requestPasswordReset,
    user,
    signout,
  } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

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
    if (hasPasswordLogin && !currentPassword) {
      setErr("Enter your current password.");
      return;
    }

    setSubmitting(true);
    try {
      const ok = hasPasswordLogin
        ? await changeAccountPassword(currentPassword, password)
        : await setAccountPassword(password);
      if (ok) {
        setCurrentPassword("");
        setPassword("");
        setConfirmPassword("");
      }
    } catch {
      setErr("Unable to update your password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    if (!user?.email) {
      setErr("No email is available on this account.");
      return;
    }
    setSendingReset(true);
    setErr(null);
    try {
      await requestPasswordReset(user.email);
      await signout();
      window.location.href = "/";
    } catch {
      setErr("Unable to start password reset right now. Please try again.");
    } finally {
      setSendingReset(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: C.primarySoft, color: C.primary }}
        >
          <KeyRound size={16} />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            {hasPasswordLogin ? "Change password" : "Set a password"}
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            {hasPasswordLogin
              ? "Enter your current password, then choose a new one."
              : "You signed in with Google or Microsoft. Add a password to also use email sign-in."}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
        {err && (
          <div
            role="alert"
            aria-live="polite"
            className="md:col-span-2 flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
            style={{
              borderColor: "var(--ev-red-line)",
              background: "var(--ev-red-soft)",
              color: "var(--ev-red-ink)",
            }}
          >
            <span>{err}</span>
          </div>
        )}
        {hasPasswordLogin && (
          <div className="md:col-span-2 space-y-2">
            <Field label="Current password" required>
              <PasswordInput
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                autoComplete="current-password"
                icon={<KeyRound size={14} />}
              />
            </Field>
            <button
              type="button"
              onClick={() => void handleForgotPassword()}
              disabled={sendingReset}
              className="text-xs font-semibold"
              style={{ color: C.primary }}
            >
              {sendingReset ? "Sending reset email..." : "Forgot password? Use email reset"}
            </button>
          </div>
        )}
        <Field label="New password" required hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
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
        <div className="md:col-span-2 flex justify-end">
          <PrimaryBtn type="submit" disabled={submitting}>
            {submitting ? "Saving..." : hasPasswordLogin ? "Update password" : "Save password"}
          </PrimaryBtn>
        </div>
      </form>
    </Card>
  );
}
