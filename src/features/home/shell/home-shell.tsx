import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";
import { C, Input, PrimaryBtn } from "@/features/home/shared/ui-kit";
import {
  Bell,
  Briefcase,
  ClipboardList,
  FileText,
  Menu,
  MessageSquare,
  Plus,
  Search,
  UserCheck,
  Users,
  Inbox,
} from "lucide-react";
import type { NotificationType } from "@/lib/api/notifications";

export type HomeTab =
  | "dashboard"
  | "readiness"
  | "evidence"
  | "objectives"
  | "knowledge"
  | "feedback"
  | "report"
  | "settings";

export type HomeGlobalSearchResultItem = {
  id: string;
  title: string;
  description: string;
  section: "objectives" | "evidence" | "knowledge";
};

type HeaderNotification = {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

const DEFAULT_NOTIFICATION_HREF: Record<NotificationType, string> = {
  feedback: "/feedback",
  auto_capture: "/",
  objective: "/objectives",
  assessment: "/report",
  team: "/settings/team",
  evidence: "/evidence",
  business_case: "/report",
};

export function TopHeader({
  title,
  onCapture,
  captureLabel = "Capture Evidence",
  onMenuClick,
  globalSearchQuery,
  onGlobalSearchQueryChange,
  globalSearchResults,
  onGlobalSearchSelect,
}: {
  title: string;
  onCapture: () => void;
  captureLabel?: string;
  onMenuClick: () => void;
  globalSearchQuery: string;
  onGlobalSearchQueryChange: (next: string) => void;
  globalSearchResults: {
    objectives: HomeGlobalSearchResultItem[];
    evidence: HomeGlobalSearchResultItem[];
    knowledge: HomeGlobalSearchResultItem[];
  };
  onGlobalSearchSelect: (item: HomeGlobalSearchResultItem) => void;
}) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const unreadCountQueryKey = ["header-notifications-unread-count", userId] as const;

  const [open, setOpen] = useState(false);
  const [panelNotifications, setPanelNotifications] = useState<HeaderNotification[]>([]);
  const [isLoadingPanel, setIsLoadingPanel] = useState(false);

  const loadUnreadNotifications = async (): Promise<HeaderNotification[]> => {
    if (!userId) return [];

    const withHref = await (supabase.from("notifications") as any)
      .select("id, type, title, description, href, is_read, created_at")
      .eq("user_id", userId)
      .eq("is_read", false)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!withHref.error) {
      return (withHref.data ?? []) as HeaderNotification[];
    }

    // Fallback for environments where the href migration is not applied yet.
    const withoutHref = await (supabase.from("notifications") as any)
      .select("id, type, title, description, is_read, created_at")
      .eq("user_id", userId)
      .eq("is_read", false)
      .order("created_at", { ascending: false })
      .limit(20);
    if (withoutHref.error) throw withoutHref.error;
    return ((withoutHref.data ?? []) as Array<Omit<HeaderNotification, "href">>).map((row) => ({
      ...row,
      href: null,
    }));
  };

  const { data: unreadCount = 0 } = useQuery({
    queryKey: unreadCountQueryKey,
    enabled: Boolean(userId),
    queryFn: async (): Promise<number> => {
      const { count, error } = await (supabase.from("notifications") as any)
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false);
      if (error) throw error;
      return typeof count === "number" ? count : 0;
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async (notificationIds: string[]) => {
      if (!userId) throw new Error("No active session found.");
      if (notificationIds.length === 0) return;

      const { error } = await (supabase.from("notifications") as any)
        .update({ is_read: true })
        .eq("user_id", userId)
        .in("id", notificationIds);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData(unreadCountQueryKey, 0);
    },
    onError: (error: Error) => {
      // Keep badge cleared. The user already opened/saw the panel.
      console.error("[notifications] mark read failed:", error);
    },
  });

  const unread = typeof unreadCount === "number" ? unreadCount : 0;
  const hasSearchQuery = globalSearchQuery.length > 0;
  const hasGlobalResults =
    globalSearchResults.objectives.length > 0 ||
    globalSearchResults.evidence.length > 0 ||
    globalSearchResults.knowledge.length > 0;
  const groupedSearchResults: Array<{
    key: "objectives" | "evidence" | "knowledge";
    label: string;
    items: HomeGlobalSearchResultItem[];
  }> = [
    { key: "objectives", label: "Objectives", items: globalSearchResults.objectives },
    { key: "evidence", label: "Evidence", items: globalSearchResults.evidence },
    { key: "knowledge", label: "Knowledge", items: globalSearchResults.knowledge },
  ];
  function formatNotificationTime(createdAt: string): string {
    const parsed = new Date(createdAt);
    const ts = parsed.getTime();
    if (Number.isNaN(ts)) return "";
    const elapsedMs = Date.now() - ts;
    const elapsedMinutes = Math.max(1, Math.floor(elapsedMs / (1000 * 60)));
    if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;
    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) return `${elapsedHours}h ago`;
    const elapsedDays = Math.floor(elapsedHours / 24);
    if (elapsedDays === 1) return "Yesterday";
    return `${elapsedDays}d ago`;
  }
  function getNotificationVisual(type: NotificationType) {
    if (type === "feedback")
      return { Icon: MessageSquare, iconClassName: "bg-blue-50 text-blue-600" };
    if (type === "auto_capture")
      return { Icon: Inbox, iconClassName: "bg-blue-50 text-indigo-600" };
    if (type === "objective")
      return { Icon: UserCheck, iconClassName: "bg-blue-50 text-emerald-600" };
    if (type === "team") return { Icon: Users, iconClassName: "bg-blue-50 text-violet-600" };
    if (type === "evidence")
      return { Icon: ClipboardList, iconClassName: "bg-blue-50 text-amber-700" };
    if (type === "business_case")
      return { Icon: Briefcase, iconClassName: "bg-blue-50 text-sky-700" };
    return { Icon: FileText, iconClassName: "bg-blue-50 text-slate-600" };
  }

  function resolveNotificationHref(notification: HeaderNotification): string {
    const href = notification.href?.trim();
    if (href && href.startsWith("/")) return href;
    return DEFAULT_NOTIFICATION_HREF[notification.type] ?? "/";
  }

  function handleNotificationClick(notification: HeaderNotification) {
    const href = resolveNotificationHref(notification);
    closeNotificationsPanel();
    void navigate({ to: href });
  }

  async function loadPanelContents() {
    if (!userId) {
      setPanelNotifications([]);
      setIsLoadingPanel(false);
      return;
    }

    setIsLoadingPanel(true);
    try {
      const nextRows = await loadUnreadNotifications();
      setPanelNotifications(nextRows);
      // Opening the panel counts as reading; clear badge immediately then persist.
      queryClient.setQueryData(unreadCountQueryKey, 0);
      if (nextRows.length > 0) {
        void markAllReadMutation.mutateAsync(nextRows.map((row) => row.id));
      }
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Unable to load notifications right now."));
      setPanelNotifications([]);
    } finally {
      setIsLoadingPanel(false);
    }
  }

  function closeNotificationsPanel() {
    setOpen(false);
    setPanelNotifications([]);
    setIsLoadingPanel(false);
  }

  function toggle() {
    if (open) {
      closeNotificationsPanel();
      return;
    }
    // Open immediately so the bell always feels responsive.
    setOpen(true);
    void loadPanelContents();
  }
  return (
    <header
      className="h-16 sticky top-0 z-30 border-b print-hide print:hidden"
      style={{ background: C.bg, borderColor: C.border }}
    >
      <div className="max-w-7xl mx-auto w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-[var(--ev-muted)] shrink-0"
            style={{ color: C.slate }}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <h1
            className="font-display text-lg md:text-xl font-normal tracking-[-0.02em] truncate"
            style={{ color: C.navy }}
          >
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <div className="hidden md:block w-72 relative">
            <Input
              value={globalSearchQuery}
              onChange={(e) => onGlobalSearchQueryChange(e.target.value)}
              placeholder="Search your work"
              icon={<Search size={14} />}
            />
            {hasSearchQuery && (
              <div
                className="absolute left-0 right-0 top-full mt-2 z-40 rounded-lg border bg-card shadow-xl max-h-[420px] overflow-y-auto"
                style={{ borderColor: C.border }}
              >
                {groupedSearchResults.map((group) =>
                  group.items.length > 0 ? (
                    <div
                      key={group.key}
                      className="px-3 py-2 border-b last:border-b-0"
                      style={{ borderColor: C.border }}
                    >
                      <div className="text-[11px] font-semibold mb-2" style={{ color: C.subtle }}>
                        {group.label}
                      </div>
                      <div className="space-y-1">
                        {group.items.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => onGlobalSearchSelect(item)}
                            className="w-full rounded-md border px-2.5 py-2 text-left hover:bg-[var(--ev-bg)] transition-colors"
                            style={{ borderColor: C.border }}
                          >
                            <div
                              className="text-sm font-semibold truncate"
                              style={{ color: C.navy }}
                            >
                              {item.title}
                            </div>
                            <div
                              className="text-xs mt-0.5 line-clamp-2 break-words"
                              style={{ color: C.slate }}
                            >
                              {item.description}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null,
                )}
                {!hasGlobalResults && (
                  <div className="px-4 py-6 text-center text-xs" style={{ color: C.subtle }}>
                    No matches found in objectives, evidence, or knowledge.
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="relative shrink-0">
            <button
              onClick={toggle}
              aria-label="Notifications"
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[var(--ev-muted)] relative"
              style={{ color: C.slate }}
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center bg-red-500">
                  {unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {open && (
                <>
                  <div className="fixed inset-0 z-30" onClick={closeNotificationsPanel} />
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-11 z-40 w-[340px] max-w-[90vw] bg-card rounded-2xl shadow-2xl border"
                    style={{ borderColor: C.border }}
                  >
                    <div className="px-4 py-3 border-b" style={{ borderColor: C.border }}>
                      <div className="text-sm font-bold" style={{ color: C.navy }}>
                        Notifications
                      </div>
                    </div>
                    <div className="max-h-[400px] overflow-y-auto">
                      {isLoadingPanel && (
                        <div className="px-4 py-8 text-center text-xs" style={{ color: C.subtle }}>
                          Loading notifications…
                        </div>
                      )}
                      {!isLoadingPanel && panelNotifications.length === 0 && (
                        <div className="px-4 py-8 text-center text-xs" style={{ color: C.subtle }}>
                          Your workspace alerts are completely up to date.
                        </div>
                      )}
                      {!isLoadingPanel &&
                        panelNotifications.map((n) => {
                          const { Icon, iconClassName } = getNotificationVisual(n.type);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                handleNotificationClick(n);
                              }}
                              className="w-full text-left px-4 py-3 border-b flex gap-3 hover:bg-[var(--ev-bg)] transition-colors"
                              style={{ borderColor: C.border }}
                            >
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconClassName}`}
                              >
                                <Icon size={16} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div
                                  className="text-xs font-semibold truncate"
                                  style={{ color: C.navy }}
                                >
                                  {n.title}
                                </div>
                                <div
                                  className="text-[11px] mt-0.5 leading-snug"
                                  style={{ color: C.slate }}
                                >
                                  {n.description}
                                </div>
                                <div className="text-[10px] mt-1" style={{ color: C.subtle }}>
                                  {formatNotificationTime(n.created_at)}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          <PrimaryBtn onClick={onCapture}>
            <Plus size={16} />
            <span className="hidden sm:inline">{captureLabel}</span>
            <span className="sm:hidden">
              {captureLabel.toLowerCase().includes("knowledge") ? "Log" : "Capture"}
            </span>
          </PrimaryBtn>
        </div>
      </div>
    </header>
  );
}
