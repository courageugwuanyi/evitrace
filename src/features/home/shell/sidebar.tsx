import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowsLeftRight,
  Bell,
  BookOpen,
  ChartLineUp,
  ChatsCircle,
  Desktop,
  FileText,
  Flask,
  GearSix,
  House,
  ListChecks,
  Moon,
  Plugs,
  PlugsConnected,
  PuzzlePiece,
  SidebarSimple,
  SignOut,
  SquaresFour,
  Stack,
  Sun,
  Target,
  TrendUp,
  UserCircle,
  UsersThree,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { BrandLogo, BrandMark } from "@/components/brand-logo";
import { useAuth } from "@/lib/auth";
import { setThemePreference, useThemePreference, type ThemePreference } from "@/lib/theme";
import { useWorkspace } from "@/features/home/context/WorkspaceContext";
import type { SettingsSection, Tab } from "@/features/home/shared/navigation";
import { getDisplayName } from "@/features/home/shared/text-utils";

type NavItem = {
  tab: Tab;
  section?: SettingsSection;
  label: string;
  icon: Icon;
  engineerOnly?: boolean;
};

type NavArea = { id: string; label: string; icon: Icon; color: string; items: NavItem[] };

const AREAS: NavArea[] = [
  {
    id: "work",
    label: "Work",
    icon: House,
    color: "var(--ev-logo-violet)",
    items: [
      { tab: "dashboard", label: "Dashboard", icon: SquaresFour },
      { tab: "evidence", label: "Evidence Log", icon: Stack },
      { tab: "knowledge", label: "Knowledge Hub", icon: BookOpen, engineerOnly: true },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    icon: TrendUp,
    color: "var(--ev-logo-pink)",
    items: [
      { tab: "objectives", label: "Objectives", icon: Target },
      { tab: "feedback", label: "360 Feedback", icon: ChatsCircle, engineerOnly: true },
      { tab: "readiness", label: "Promotion Readiness", icon: ChartLineUp },
      { tab: "report", label: "Reviews & Reports", icon: FileText, engineerOnly: true },
    ],
  },
  {
    id: "connect",
    label: "Connect",
    icon: PlugsConnected,
    color: "var(--ev-logo-blue)",
    items: [
      {
        tab: "settings",
        section: "integrations",
        label: "Integrations",
        icon: Plugs,
        engineerOnly: true,
      },
      {
        tab: "settings",
        section: "extension",
        label: "Capture preferences",
        icon: PuzzlePiece,
        engineerOnly: true,
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: GearSix,
    color: "var(--ev-navy)",
    items: [
      {
        tab: "settings",
        section: "profile",
        label: "Profile",
        icon: UserCircle,
        engineerOnly: true,
      },
      {
        tab: "settings",
        section: "notifications",
        label: "Notifications",
        icon: Bell,
        engineerOnly: true,
      },
      {
        tab: "settings",
        section: "framework",
        label: "Competency Framework",
        icon: ListChecks,
        engineerOnly: true,
      },
      {
        tab: "settings",
        section: "dashboard",
        label: "Sample content",
        icon: Flask,
        engineerOnly: true,
      },
    ],
  },
];

const HOME_SEARCH = { tab: undefined, section: undefined, action: undefined };

const THEME_OPTIONS: Array<{ id: ThemePreference; label: string; icon: Icon }> = [
  { id: "system", label: "Match system", icon: Desktop },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ev-navy)]";
const iconButton = `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${focusRing}`;

const ThemeSwitch = () => {
  const preference = useThemePreference();
  return (
    <div role="group" aria-label="Theme" className="flex rounded-lg bg-muted p-0.5">
      {THEME_OPTIONS.map(({ id, label, icon: ThemeIcon }) => {
        const active = preference === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setThemePreference(id)}
            className={`flex h-7 flex-1 items-center justify-center rounded-md transition-colors ${focusRing} ${
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ThemeIcon size={15} weight={active ? "fill" : "regular"} />
          </button>
        );
      })}
    </div>
  );
};

const DesktopAppCard = () => {
  const [asked, setAsked] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setAsked(true)}
      className={`flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-[var(--ev-border-strong)] ${focusRing}`}
    >
      <Desktop size={20} weight="fill" className="shrink-0 text-[var(--ev-logo-blue)]" />
      <span className="min-w-0 leading-tight">
        <span className="block text-[13px] font-medium text-foreground">Get the desktop app</span>
        <span role="status" className="mt-1 block text-xs text-muted-foreground">
          {asked ? "Coming soon" : "Mac, Windows, Linux"}
        </span>
      </span>
    </button>
  );
};

type SidebarProps = {
  tab: Tab;
  settingsSection: SettingsSection;
  setTab: (tab: Tab) => void;
  onOpenSection: (section: SettingsSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  selectedEngineerId?: string | null;
  onOpenTeamOverview?: () => void;
};

export const Sidebar = ({
  tab,
  settingsSection,
  setTab,
  onOpenSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  selectedEngineerId = null,
  onOpenTeamOverview,
}: SidebarProps) => {
  const { user, signout } = useAuth();
  const { mode, setMode, isManagerAccount, loading } = useWorkspace();
  const reduceMotion = useReducedMotion();
  const [peekId, setPeekId] = useState<string | null>(null);
  const isManager = mode === "manager";

  const isVisible = (item: NavItem) => {
    if (!isManager) return true;
    if (item.engineerOnly) return false;
    return selectedEngineerId ? true : item.tab === "dashboard";
  };
  const areas = AREAS.map((area) => ({ ...area, items: area.items.filter(isVisible) })).filter(
    (area) => area.items.length > 0,
  );

  const isActive = (item: NavItem) => {
    if (isManager && item.tab === "dashboard" && selectedEngineerId) return false;
    if (item.tab !== tab) return false;
    if (!item.section) return true;
    return item.section === (settingsSection === "team" ? "profile" : settingsSection);
  };
  const activeArea = areas.find((area) => area.items.some(isActive)) ?? areas[0];
  const panelArea = (collapsed && areas.find((area) => area.id === peekId)) || activeArea;
  const showPanel = !collapsed || peekId !== null;

  const openItem = (item: NavItem) => {
    if (isManager && item.tab === "dashboard") onOpenTeamOverview?.();
    else if (item.section) onOpenSection(item.section);
    else setTab(item.tab);
    onCloseMobile();
  };

  const displayName = getDisplayName(user?.fullName, user?.email);
  const initials =
    displayName
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "US";
  const role = user
    ? `${user.currentLevel || "Engineer"}${user.team ? ` · ${user.team}` : ""}`
    : "";
  const switchLabel = `Switch to ${isManager ? "engineer" : "manager"}`;

  const handleSignout = () => {
    void signout();
    onCloseMobile();
    toast.success("Signed out");
  };

  const renderItem = (item: NavItem) => {
    const active = isActive(item);
    const isTeamHome = isManager && item.tab === "dashboard";
    const ItemIcon = isTeamHome ? UsersThree : item.icon;
    return (
      <button
        key={item.label}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => openItem(item)}
        className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors ${focusRing} ${
          active
            ? "bg-[var(--ev-accent-soft)] font-medium text-foreground"
            : "text-[var(--ev-slate)] hover:bg-muted hover:text-foreground"
        }`}
      >
        <ItemIcon size={18} weight={active ? "fill" : "regular"} className="shrink-0" />
        <span className="truncate">{isTeamHome ? "Team" : item.label}</span>
      </button>
    );
  };

  const renderFooter = () => (
    <div className="space-y-3 p-3">
      {!isManager && <DesktopAppCard />}
      <ThemeSwitch />
      <div className="flex items-center gap-2.5 border-t pt-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-[var(--ev-on-action)]">
          {initials}
        </div>
        <div className="min-w-0 flex-1 leading-tight" title={user?.email ?? undefined}>
          <div className="truncate text-[13px] font-medium text-foreground">{displayName}</div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{role}</div>
        </div>
        <button
          type="button"
          onClick={handleSignout}
          title="Log out"
          aria-label="Log out"
          className={iconButton}
        >
          <SignOut size={18} />
        </button>
      </div>
    </div>
  );

  const renderRailArea = (area: NavArea) => {
    const active = area.id === activeArea?.id;
    const AreaIcon = area.icon;
    return (
      <button
        key={area.id}
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={() => {
          if (!active) openItem(area.items[0]);
        }}
        onMouseEnter={() => setPeekId(area.id)}
        onFocus={() => setPeekId(area.id)}
        className={`group flex w-full flex-col items-center gap-1 rounded-xl py-1 ${focusRing}`}
      >
        <span className="relative flex h-9 w-11 items-center justify-center">
          {active && (
            <motion.span
              layoutId="rail-active"
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
              }
              className="absolute inset-0 rounded-xl bg-[var(--ev-accent-soft)]"
            />
          )}
          <AreaIcon
            size={20}
            weight={active ? "fill" : "regular"}
            className={`relative transition-colors ${active ? "" : "text-muted-foreground group-hover:text-foreground"}`}
            style={active ? { color: area.color } : undefined}
          />
        </span>
        <span
          className={`text-[11px] leading-none transition-colors ${
            active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
          }`}
        >
          {area.label}
        </span>
      </button>
    );
  };

  return (
    <>
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden h-screen lg:flex print-hide print:hidden"
        onMouseLeave={() => setPeekId(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPeekId(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setPeekId(null);
        }}
      >
        <div className="relative z-10 flex w-[72px] flex-col border-r bg-[var(--ev-bg)]">
          <Link
            to="/"
            search={HOME_SEARCH}
            aria-label="Go to home"
            className={`flex h-16 shrink-0 items-center justify-center ${focusRing}`}
          >
            <BrandMark size={32} alt="" />
          </Link>
          <nav aria-label="Areas" className="flex flex-1 flex-col gap-2 px-2 py-3">
            {areas.filter((area) => area.id !== "settings").map(renderRailArea)}
          </nav>
          <div className="flex flex-col items-center gap-2 px-2 pb-3">
            {collapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className={iconButton}
              >
                <SidebarSimple size={19} />
              </button>
            )}
            {isManagerAccount && (
              <button
                type="button"
                onClick={() => setMode(isManager ? "engineer" : "manager")}
                title={switchLabel}
                aria-label={`${switchLabel} workspace`}
                className={iconButton}
              >
                <ArrowsLeftRight size={19} />
              </button>
            )}
            {areas.filter((area) => area.id === "settings").map(renderRailArea)}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showPanel && panelArea && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, x: reduceMotion ? 0 : -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduceMotion ? 0 : -12 }}
              transition={{ duration: 0.16 }}
              className={`flex w-[232px] flex-col border-r bg-[var(--ev-bg)] ${
                collapsed ? "absolute inset-y-0 left-[72px] shadow-2xl" : ""
              }`}
            >
              <div className="flex h-16 shrink-0 items-center justify-between pl-5 pr-3">
                <span className="font-display text-lg tracking-[-0.02em] text-foreground">
                  {isManager && !selectedEngineerId ? "Manager" : panelArea.label}
                </span>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => {
                      setPeekId(null);
                      onToggleCollapse();
                    }}
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                    className={iconButton}
                  >
                    <SidebarSimple size={19} />
                  </button>
                )}
              </div>
              <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
                {loading ? (
                  <div className="h-9 w-full animate-pulse rounded-lg bg-muted" />
                ) : (
                  panelArea.items.map(renderItem)
                )}
              </nav>
              {renderFooter()}
            </motion.div>
          )}
        </AnimatePresence>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 lg:hidden print-hide"
            style={{ background: "var(--ev-overlay)" }}
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: reduceMotion ? 0 : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: reduceMotion ? 0 : "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col border-r bg-[var(--ev-bg)]"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b pl-4 pr-3">
                <Link to="/" search={HOME_SEARCH} aria-label="Go to home">
                  <BrandLogo size={30} />
                </Link>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close menu"
                  className={iconButton}
                >
                  <X size={18} />
                </button>
              </div>
              <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                {areas.map((area) => (
                  <div key={area.id} className="space-y-0.5">
                    <div className="px-2.5 pb-1.5 text-xs text-muted-foreground">{area.label}</div>
                    {area.items.map(renderItem)}
                  </div>
                ))}
              </nav>
              {isManagerAccount && (
                <button
                  type="button"
                  onClick={() => setMode(isManager ? "engineer" : "manager")}
                  className={`mx-3 flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-[var(--ev-slate)] hover:bg-muted ${focusRing}`}
                >
                  <ArrowsLeftRight size={18} />
                  {switchLabel}
                </button>
              )}
              {renderFooter()}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
