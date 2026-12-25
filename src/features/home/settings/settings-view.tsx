import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { type SettingsSection } from "@/features/home/shared/navigation";
import { getSettingsSectionPath } from "@/features/home/shell/route-state";
import { C, Card, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";
import { Backdrop } from "@/features/home/shared/overlays";
import {
  EMPTY_PROFILE_TEAM_DRAFT,
  hasProfileTeamDraftChanges,
  profileTeamDraftFromUser,
  SETTINGS_SECTION_ITEMS,
} from "@/features/home/settings/settings-view-model";
import {
  DashboardSamplesSettings,
  type SampleContentVisibility,
} from "@/features/home/settings/settings-ui";
import { ProfileSettings } from "@/features/home/settings/settings-profile";
import { TeamSettings } from "@/features/home/settings/settings-team";
import { NotificationsSettings } from "@/features/home/settings/settings-notifications";
import { ExtensionSettings } from "@/features/home/settings/settings-extension";
import { ConnectOptions } from "@/features/connect/connect-options";
import { FrameworkSettings } from "@/features/home/settings/settings-framework";
import { useWorkspace } from "@/features/home/context/WorkspaceContext";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";

export function SettingsView({
  sampleContent,
  onSampleContentChange,
  section,
  onSectionChange,
}: {
  sampleContent: SampleContentVisibility;
  onSampleContentChange: (next: SampleContentVisibility) => void;
  section: SettingsSection;
  onSectionChange: (next: SettingsSection) => void;
}) {
  const { user, updateUser } = useAuth();
  const { mode } = useWorkspace();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(EMPTY_PROFILE_TEAM_DRAFT);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const isProfileOrTeamSection = section === "profile" || section === "team";
  const isManagerMode = mode === "manager";
  const visibleSettingsSections = useMemo(
    () =>
      isManagerMode
        ? SETTINGS_SECTION_ITEMS.filter((item) => item.id === "profile")
        : SETTINGS_SECTION_ITEMS,
    [isManagerMode],
  );

  useEffect(() => {
    if (!user) return;
    setDraft(profileTeamDraftFromUser(user));
  }, [user]);

  useEffect(() => {
    if (!isManagerMode || section === "profile") return;
    onSectionChange("profile");
    void navigate({ to: getSettingsSectionPath("profile") });
  }, [isManagerMode, navigate, onSectionChange, section]);

  const hasProfileTeamChanges = useMemo(
    () => hasProfileTeamDraftChanges(draft, user),
    [draft, user],
  );

  function updateDraft(next: Partial<typeof draft>) {
    setDraft((prev) => ({ ...prev, ...next }));
  }

  async function saveAllSettings() {
    if (!user) return;
    if (!hasProfileTeamChanges) {
      toast.success("All settings are already up to date.");
      return;
    }

    setIsSavingAll(true);
    const unifiedCurrentLevel = draft.currentLevel.trim();
    const ok = await updateUser({
      fullName: draft.fullName.trim(),
      email: draft.email.trim(),
      currentLevel: unifiedCurrentLevel,
      jobTitle: unifiedCurrentLevel,
      targetLevel: draft.targetLevel.trim(),
      manager: draft.manager.trim(),
      managerEmail: draft.managerEmail.trim(),
      team: draft.team.trim(),
      skipLevel: draft.skipLevel.trim(),
    });
    setIsSavingAll(false);

    if (!ok) {
      toast.error("Unable to save settings right now.");
      return;
    }

    toast.success("All settings saved");
  }

  async function handleDeleteAccount() {
    try {
      setIsDeletingAccount(true);
      const { error } = await supabase.rpc("delete_user_account");
      if (error) throw error;
      toast.success("Account deleted permanently.");
      await supabase.auth.signOut();
      void navigate({ to: "/", replace: true });
    } catch (error) {
      const message = getSafeErrorMessage(error, "Failed to delete account.");
      toast.error(message);
    } finally {
      setIsDeletingAccount(false);
      setShowConfirmModal(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-2 lg:hidden">
        <nav aria-label="Settings" className="flex gap-1 overflow-x-auto">
          {visibleSettingsSections.map((it) => {
            const Icon = it.icon;
            const active = section === it.id;
            return (
              <Link
                key={it.id}
                to={getSettingsSectionPath(it.id)}
                onClick={() => onSectionChange(it.id)}
                className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium whitespace-nowrap transition-colors"
                style={{
                  background: active ? C.primarySoft : "transparent",
                  color: active ? C.primary : C.slate,
                }}
                onMouseEnter={(e) => {
                  if (!active) e.currentTarget.style.background = "var(--ev-muted)";
                }}
                onMouseLeave={(e) => {
                  if (!active) e.currentTarget.style.background = "transparent";
                }}
              >
                <Icon size={16} className="shrink-0" />
                <span className="truncate">{it.label}</span>
              </Link>
            );
          })}
        </nav>
      </Card>

      <div className="max-w-5xl space-y-6">
        {isManagerMode ? (
          <ManagerIdentityCard
            fullName={user?.fullName ?? null}
            email={user?.email ?? null}
            currentLevel={user?.currentLevel ?? null}
          />
        ) : (
          <>
            {(section === "profile" || section === "team") && (
              <>
                <ProfileSettings draft={draft} onChange={updateDraft} />
                <TeamSettings />
              </>
            )}
            {section === "notifications" && <NotificationsSettings />}
            {section === "integrations" && (
              <div className="max-w-3xl">
                <p className="mb-5 text-sm leading-relaxed" style={{ color: C.slate }}>
                  Choose how your work gets into Evitrace.
                </p>
                <ConnectOptions />
              </div>
            )}
            {section === "extension" && <ExtensionSettings />}
            {section === "framework" && <FrameworkSettings />}
            {section === "dashboard" && (
              <DashboardSamplesSettings
                sampleContent={sampleContent}
                onSampleContentChange={onSampleContentChange}
              />
            )}
          </>
        )}
        {!isManagerMode && (
          <>
            {isProfileOrTeamSection && (
              <div className="border-t pt-4" style={{ borderColor: C.border }}>
                <div className="flex justify-end">
                  <PrimaryBtn onClick={() => void saveAllSettings()} disabled={isSavingAll}>
                    <Save size={14} />
                    {isSavingAll ? "Saving..." : "Save All Settings"}
                  </PrimaryBtn>
                </div>
              </div>
            )}
            <div
              hidden={!isProfileOrTeamSection}
              className="border-t pt-6 mt-8"
              style={{ borderColor: C.border }}
            >
              <div
                className="rounded-md border px-4 py-4"
                style={{ borderColor: C.border, background: C.card }}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <AlertTriangle size={16} style={{ color: C.subtle }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs font-bold " style={{ color: C.subtle }}>
                      Danger Zone
                    </div>
                    <p className="mt-1 text-sm leading-relaxed" style={{ color: C.slate }}>
                      Permanently delete your account and all related workspace data. This action
                      cannot be undone.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      className="mt-3 h-9 px-3 rounded-lg border text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                      style={{
                        borderColor: "var(--ev-red)",
                        color: "var(--ev-red-ink)",
                        background: "var(--ev-red-soft)",
                      }}
                      disabled={isDeletingAccount}
                    >
                      {isDeletingAccount ? "Deleting account..." : "Delete account"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <AnimatePresence>
        {showConfirmModal && !isManagerMode && (
          <Backdrop onClose={() => setShowConfirmModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.2 }}
              className="bg-card rounded-2xl shadow-2xl w-full max-w-md border"
              style={{ borderColor: C.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: "var(--ev-red-soft)" }}
                  >
                    <AlertTriangle size={18} style={{ color: C.red }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-base font-bold" style={{ color: C.navy }}>
                      Delete account permanently?
                    </div>
                    <div className="text-sm mt-1.5 leading-relaxed" style={{ color: C.slate }}>
                      This removes your login, evidence logs, objectives, and reporting
                      relationships. This action cannot be undone.
                    </div>
                  </div>
                </div>
              </div>
              <div
                className="px-5 py-3 border-t flex items-center justify-end gap-2"
                style={{ borderColor: C.border, background: C.bg }}
              >
                <GhostBtn onClick={() => setShowConfirmModal(false)} disabled={isDeletingAccount}>
                  Cancel
                </GhostBtn>
                <button
                  type="button"
                  onClick={() => void handleDeleteAccount()}
                  disabled={isDeletingAccount}
                  className="px-3 py-1.5 rounded-lg text-sm font-semibold text-[var(--ev-on-action)] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ background: C.red }}
                >
                  {isDeletingAccount ? "Deleting..." : "Delete account"}
                </button>
              </div>
            </motion.div>
          </Backdrop>
        )}
      </AnimatePresence>
    </div>
  );
}

function ManagerIdentityCard({
  fullName,
  email,
  currentLevel,
}: {
  fullName: string | null;
  email: string | null;
  currentLevel: string | null;
}) {
  return (
    <div className="bg-card border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
        <h3 className="text-xs font-bold text-slate-700 ">Manager Profile Identity</h3>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
        <IdentityField label="Full Name" value={fullName ?? "Not Provided"} />
        <IdentityField label="Corporate Email" value={email ?? "Not Provided"} />
        <IdentityField
          label="Current Corporate Title"
          value={currentLevel ?? "Manager Profile Context"}
        />
      </div>
      <div className="px-5 py-3 bg-slate-50/30 border-t border-slate-100 flex items-center gap-2">
        <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-500 rounded-md px-1.5 py-0.5 font-mono">
          INFO
        </span>
        <p className="text-[11px] italic text-slate-400 leading-normal">
          Manager profile details are synced from your active account context. Toggle to Developer
          Space to manage personal notification and extension preferences.
        </p>
      </div>
    </div>
  );
}

function IdentityField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <span className="block text-[10px] font-bold text-slate-400 ">{label}</span>
      <span className="text-xs font-semibold text-slate-800 block truncate" title={value}>
        {value}
      </span>
    </div>
  );
}
