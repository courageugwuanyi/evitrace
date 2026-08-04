import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  FileText,
  LayoutDashboard,
  ListTodo,
  MessageCircleHeart,
  Plus,
  Search,
  Sparkles,
  TableProperties,
  Target,
  TrendingUp,
} from "lucide-react";
import { initialEvidence, initialObjectives } from "@/features/home/shared/models";
import { Badge, BrandMark, C, SourceIcon } from "@/features/home/shared/ui-kit";
import { motion, useReducedMotion } from "framer-motion";

/** Shared glass surface tokens for marketing previews */
export const glass = {
  shell:
    "rounded-2xl border border-white/70 bg-white/40 backdrop-blur-2xl shadow-[0_32px_80px_rgba(9,30,66,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]",
  card:
    "rounded-xl border border-white/80 bg-white/75 backdrop-blur-xl shadow-[0_4px_24px_rgba(9,30,66,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]",
  cardHover:
    "rounded-xl border border-white/80 bg-white/75 backdrop-blur-xl shadow-[0_4px_24px_rgba(9,30,66,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_rgba(9,30,66,0.1)]",
  inset: "rounded-lg border border-white/60 bg-white/50 backdrop-blur-md",
} as const;

const PREVIEW_INBOX = [
  {
    id: "SAMPLE-INBOX-RFC-01",
    source: "Confluence",
    title: "Draft RFC needs competency mapping: checkout resiliency failover strategy",
    suggestion: ["System Design", "Communication"],
    when: "2d ago",
  },
  {
    id: "SAMPLE-INBOX-QUERY-02",
    source: "GitHub",
    title: "Merged optimization PR: removed N+1 query bottleneck on order timeline endpoint",
    suggestion: ["Code Quality", "Analytical Thinking"],
    when: "5d ago",
  },
  {
    id: "SAMPLE-INBOX-INCIDENT-03",
    source: "PagerDuty",
    title: "Incident note captured: led SEV-2 cache stampede response and postmortem actions",
    suggestion: ["Delivery", "Leadership"],
    when: "1w ago",
  },
] as const;

const PREVIEW_EVIDENCE = initialEvidence.filter((e) => !e.isArchived).slice(0, 3);
const PREVIEW_OBJECTIVES = initialObjectives
  .filter((o) => !o.isArchived && o.status === "In Progress")
  .slice(0, 3);

const PREVIEW_STATS = {
  evidenceThisQuarter: initialEvidence.filter((e) => !e.isArchived).length,
  streak: 3,
  pendingReviewCount: 2,
  pendingEvidenceCount: 1,
  pendingObjectivesCount: 1,
  pendingPeerFeedbackCount: 0,
};

const SIDEBAR_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Evidence Log", icon: TableProperties, active: false },
  { label: "Objectives", icon: Target, active: false },
  { label: "Knowledge Hub", icon: BookOpen, active: false },
  { label: "360 Feedback", icon: MessageCircleHeart, active: false },
  { label: "Promotion Readiness", icon: TrendingUp, active: false },
  { label: "Reviews & Reports", icon: FileText, active: false },
] as const;

function PreviewStatCard({
  icon,
  label,
  value,
  helperText,
  tone,
  compact = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helperText?: string;
  tone: "info" | "success" | "warning";
  compact?: boolean;
}) {
  const toneMap = {
    info: { bg: C.primarySoft, fg: C.primary },
    success: { bg: C.greenSoft, fg: "#006644" },
    warning: { bg: C.amberSoft, fg: "#974F00" },
  } as const;
  const t = toneMap[tone];

  return (
    <div
      className="rounded-lg border bg-white"
      style={{
        borderColor: C.border,
        padding: compact ? "18px 16px" : "20px",
        minHeight: compact ? 140 : undefined,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide leading-snug" style={{ color: C.subtle }}>
          {label}
        </div>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          style={{ background: t.bg, color: t.fg }}
        >
          {icon}
        </div>
      </div>
      <div className="mt-4 text-[1.75rem] font-bold leading-none tracking-tight" style={{ color: C.navy }}>
        {value}
      </div>
      {helperText && !compact ? (
        <div className="mt-2 text-xs leading-snug" style={{ color: C.subtle }}>
          {helperText}
        </div>
      ) : compact ? (
        <div className="mt-2 text-xs leading-snug" style={{ color: C.subtle }}>
          {tone === "info"
            ? "Logged this cycle"
            : tone === "success"
              ? "Weeks with activity"
              : "Awaiting sign-off"}
        </div>
      ) : null}
    </div>
  );
}

function PreviewPendingReviewCard({ compact = false }: { compact?: boolean }) {
  const { pendingReviewCount, pendingEvidenceCount, pendingObjectivesCount, pendingPeerFeedbackCount } =
    PREVIEW_STATS;
  const items = [
    { label: "Evidence Logs", count: pendingEvidenceCount, tone: "warning" as const, icon: <FileText size={12} /> },
    { label: "SMART Objectives", count: pendingObjectivesCount, tone: "info" as const, icon: <Target size={12} /> },
    {
      label: "Peer Feedback",
      count: pendingPeerFeedbackCount,
      tone: "neutral" as const,
      icon: <MessageCircleHeart size={12} />,
    },
  ].filter((it) => it.count > 0);

  return (
    <div
      className="rounded-lg border bg-white"
      style={{
        borderColor: C.border,
        padding: compact ? "18px 16px" : "20px",
        minHeight: compact ? 140 : undefined,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide leading-snug" style={{ color: C.subtle }}>
          Pending review
        </div>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          style={{ background: C.amberSoft, color: "#974F00" }}
        >
          <Calendar size={18} />
        </div>
      </div>
      <div className="mt-4 text-[1.75rem] font-bold leading-none tracking-tight" style={{ color: C.navy }}>
        {pendingReviewCount}
      </div>
      {!compact ? (
        <>
          <div className="mt-2 text-xs leading-snug" style={{ color: C.subtle }}>
            Tracked action items currently submitted and awaiting manager sign-off.
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {items.map((it) => (
              <Badge key={it.label} tone={it.tone} icon={it.icon}>
                {it.count} {it.label}
              </Badge>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-2 text-xs leading-snug" style={{ color: C.subtle }}>
          Awaiting manager sign-off
        </div>
      )}
    </div>
  );
}

function PreviewSectionHeader({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="text-sm font-bold" style={{ color: C.navy }}>
          {title}
        </div>
        {sub && (
          <div className="mt-0.5 text-xs" style={{ color: C.subtle }}>
            {sub}
          </div>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

function PreviewInboxRow({
  source,
  title,
  when,
  suggestion,
  compact = false,
}: {
  source: string;
  title: string;
  when: string;
  suggestion: readonly string[];
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg px-2 transition-colors hover:bg-white/60 ${compact ? "py-2.5" : "py-4"}`}
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{ background: "rgba(244, 245, 247, 0.9)", color: C.slate }}
      >
        <SourceIcon source={source} size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[11px]" style={{ color: C.subtle }}>
          <span className="font-semibold uppercase tracking-wider">{source}</span>
          <span>•</span>
          <span>{when}</span>
        </div>
        <div className="mt-0.5 truncate text-sm font-semibold" style={{ color: C.navy }}>
          {title}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Sparkles size={12} style={{ color: C.primary }} />
          <span className="mr-1 text-[11px]" style={{ color: C.subtle }}>
            Suggested skills:
          </span>
          {suggestion.map((c) => (
            <span
              key={c}
              className="rounded-full border px-2 py-0.5 text-[11px]"
              style={{ borderColor: C.border, color: C.slate, background: "rgba(244,245,247,0.8)" }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewSidebar({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className={`hidden shrink-0 flex-col border-r sm:flex ${compact ? "w-48" : "w-52"}`}
      style={{ borderColor: "rgba(223,225,230,0.6)", background: "rgba(255,255,255,0.55)" }}
    >
      <div
        className={`flex items-center gap-2 border-b px-4 ${compact ? "h-12" : "h-14"}`}
        style={{ borderColor: "rgba(223,225,230,0.6)" }}
      >
        <BrandMark size={compact ? 24 : 28} />
        <div className="leading-tight">
          <div className="text-sm font-bold tracking-tight" style={{ color: C.navy }}>
            Evitrace
          </div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: C.subtle }}>
            Workspace
          </div>
        </div>
      </div>
      <nav className={`flex-1 space-y-0.5 p-2 ${compact ? "overflow-hidden" : ""}`}>
        <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Navigation
        </div>
        {SIDEBAR_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`flex items-center gap-2 rounded-lg border px-2.5 text-left font-semibold ${compact ? "h-8 text-xs" : "h-9 text-sm"}`}
              style={{
                background: item.active ? "#EEF2FF" : "transparent",
                color: item.active ? C.navy : C.slate,
                borderColor: item.active ? "#C7D2FE" : "transparent",
              }}
            >
              <Icon size={16} />
              <span className="truncate">{item.label}</span>
            </div>
          );
        })}
      </nav>
      <div className="border-t p-2" style={{ borderColor: "rgba(223,225,230,0.6)" }}>
        <div className={`${glass.inset} flex items-center gap-2 px-2.5 ${compact ? "py-1.5" : "py-2"}`}>
          <div
            className={`flex shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${compact ? "h-7 w-7" : "h-8 w-8"}`}
            style={{ background: "#5243AA" }}
          >
            JM
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-xs font-semibold" style={{ color: C.navy }}>
              Jordan Mills
            </div>
            {!compact && (
              <div className="truncate text-[10px]" style={{ color: C.subtle }}>
                Senior Engineer L3
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

function PreviewTopHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header
      className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-5 ${compact ? "h-12" : "h-14"}`}
      style={{ borderColor: "rgba(223,225,230,0.6)", background: "rgba(255,255,255,0.65)" }}
    >
      <h2 className="truncate text-base font-bold tracking-tight" style={{ color: C.navy }}>
        Dashboard
      </h2>
      <div className="hidden items-center gap-2 sm:flex">
        <div
          className={`${glass.inset} flex h-9 w-44 items-center gap-2 px-3 text-xs`}
          style={{ color: C.subtle }}
        >
          <Search size={14} />
          Search workspace…
        </div>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white"
          style={{ background: C.primary }}
        >
          <Plus size={14} />
          Capture Evidence
        </button>
      </div>
    </header>
  );
}

function PreviewDashboardBody({ compact = false }: { compact?: boolean }) {
  const inboxItems = compact ? PREVIEW_INBOX.slice(0, 2) : PREVIEW_INBOX;
  const focusItems = PREVIEW_OBJECTIVES;
  const cardPad = "p-4";

  return (
    <div className={`space-y-4 ${compact ? "p-4" : "p-4 sm:p-5"}`}>
      <div className={`grid grid-cols-1 gap-3 ${compact ? "sm:grid-cols-3" : "md:grid-cols-3"}`}>
        <PreviewStatCard
          icon={<TrendingUp size={18} />}
          label="Evidence this quarter"
          value={String(PREVIEW_STATS.evidenceThisQuarter)}
          helperText="Total evidence items captured within the current performance evaluation cycle."
          tone="info"
          compact={compact}
        />
        <PreviewStatCard
          icon={<Calendar size={18} />}
          label="Current streak"
          value={`${PREVIEW_STATS.streak} weeks`}
          helperText="Consecutive weeks with at least one active piece of evidence or knowledge log recorded."
          tone="success"
          compact={compact}
        />
        <PreviewPendingReviewCard compact={compact} />
      </div>

      <div className={`grid grid-cols-1 gap-4 ${compact ? "" : "lg:grid-cols-3 lg:gap-5"}`}>
        <div className={`space-y-4 ${compact ? "" : "lg:col-span-2"}`}>
          <div className={`rounded-lg border bg-white ${cardPad}`} style={{ borderColor: C.border }}>
            <PreviewSectionHeader
              title="Action Inbox"
              sub="Auto-captured events that need your mapping"
              right={
                <Badge tone="warning" icon={<AlertCircle size={12} />}>
                  {PREVIEW_INBOX.length} pending
                </Badge>
              }
            />
            <div className="mt-3 divide-y" style={{ borderColor: C.border }}>
              {inboxItems.map((item) => (
                <PreviewInboxRow key={item.id} {...item} compact={compact} />
              ))}
            </div>
          </div>

          {!compact && (
            <div className={`rounded-lg border bg-white ${cardPad}`} style={{ borderColor: C.border }}>
              <PreviewSectionHeader title="Recent Evidence" sub="Latest logged and verified contributions" />
              <div className="relative mt-4">
                <div
                  className="absolute bottom-1 left-[11px] top-1 w-px"
                  style={{ background: C.border }}
                  aria-hidden
                />
                <ul className="space-y-3">
                  {PREVIEW_EVIDENCE.map((ev) => (
                    <li key={ev.id} className="relative flex items-start gap-3 py-2">
                      <div
                        className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                        style={{ background: "#fff", border: `1px solid ${C.border}` }}
                      >
                        <CheckCircle2 size={14} style={{ color: C.green }} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold" style={{ color: C.navy }}>
                          {ev.title}
                        </div>
                        <div
                          className="mt-1 flex items-center gap-2 text-[11px]"
                          style={{ color: C.subtle }}
                        >
                          <span>{ev.date}</span>
                          <span aria-hidden>·</span>
                          <Badge tone="info">{ev.category}</Badge>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {!compact ? (
          <div className={`rounded-lg border bg-white h-fit ${cardPad}`} style={{ borderColor: C.border }}>
            <PreviewSectionHeader title="Current Focus Areas" sub="Active objectives in flight" />
            <div className="mt-4 space-y-2">
              {focusItems.map((o) => (
                <div
                  key={o.id}
                  className="flex items-start gap-3 rounded-md border p-3 transition-colors hover:border-[#0052CC]/30"
                  style={{ borderColor: C.border, background: C.bg }}
                >
                  <ListTodo size={16} style={{ color: C.primary }} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold" style={{ color: C.navy }}>
                      {o.title}
                    </div>
                    <div
                      className="mt-1 flex items-center gap-2 text-[11px]"
                      style={{ color: C.subtle }}
                    >
                      <Calendar size={11} />
                      Due {o.due}
                    </div>
                  </div>
                  <ChevronRight size={14} style={{ color: C.subtle }} className="mt-1 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const PREVIEW_LADDER = {
  currentLevel: "L3 Engineer",
  targetLevel: "L4 Senior Engineer",
  readiness: 72,
  topStrength: { name: "Code Quality", score: 3.75 },
  primaryGap: { name: "Leadership", score: 2.25 },
  competencies: [
    { name: "System Design", current: 2.75, target: 4, isGap: true },
    { name: "Leadership", current: 2.25, target: 4, isGap: true },
    { name: "Delivery", current: 3.5, target: 4 },
    { name: "Communication", current: 3.5, target: 4 },
    { name: "Code Quality", current: 3.75, target: 4 },
  ],
} as const;

function PreviewCompetencyBar({
  name,
  current,
  target,
  isGap = false,
}: {
  name: string;
  current: number;
  target: number;
  isGap?: boolean;
}) {
  const currentPct = (current / target) * 100;
  const targetPct = 100;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold" style={{ color: C.navy }}>
            {name}
          </span>
          {isGap && (
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
              style={{ background: C.amberSoft, color: "#974F00" }}
            >
              Gap
            </span>
          )}
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums" style={{ color: C.slate }}>
          {current.toFixed(2)} / {target}
        </span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full" style={{ background: "#EBECF0" }}>
        <div
          className="absolute inset-y-0 left-0 rounded-full opacity-30"
          style={{ width: `${targetPct}%`, background: C.primary }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${currentPct}%`,
            background: isGap ? "#FF991F" : C.green,
          }}
        />
      </div>
    </div>
  );
}

const HERO_WINS = [
  {
    id: "w1",
    repo: "github · api · merged",
    title: "Cut p95 checkout latency 38% under load",
    skills: ["System Design", "Ownership"],
    active: true,
  },
  {
    id: "w2",
    repo: "jira · ENG-1842 · done",
    title: "Unblocked billing incident runbook",
    skills: ["Incident response"],
    active: false,
  },
  {
    id: "w3",
    repo: "1:1 note · May 12",
    title: "Mentored two engineers through design review",
    skills: ["Mentorship"],
    active: false,
  },
] as const;

/** Split-poster hero: living work-to-proof surface (Variant A). */
function LandingHeroBridgePreview({ className = "" }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  const targetReadiness = PREVIEW_LADDER.readiness;
  const [readiness, setReadiness] = useState(reduceMotion ? targetReadiness : Math.max(0, targetReadiness - 4));

  useEffect(() => {
    if (reduceMotion) return;
    const t = window.setTimeout(() => setReadiness(targetReadiness), 600);
    return () => window.clearTimeout(t);
  }, [reduceMotion, targetReadiness]);

  return (
    <div className={`relative w-full max-w-full ${className}`}>
      <div
        className="relative overflow-hidden border bg-white shadow-[0_24px_48px_-24px_rgba(9,30,66,0.28)]"
        style={{ borderColor: C.border, borderRadius: 10 }}
      >
        <div
          className="flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3"
          style={{ borderColor: C.border, background: "#F4F5F7" }}
        >
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold" style={{ color: C.slate }}>
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                background: C.green,
                boxShadow: "0 0 0 3px rgba(54,179,126,0.25)",
              }}
              aria-hidden
            />
            <span className="truncate">Evidence · live</span>
          </div>
          <span className="shrink-0 text-[11px] font-medium sm:text-xs" style={{ color: C.subtle }}>
            {PREVIEW_LADDER.currentLevel} → {PREVIEW_LADDER.targetLevel}
          </span>
        </div>

        <div className="grid sm:min-h-[320px] sm:grid-cols-[1.15fr_0.85fr]">
          <div
            className="order-2 space-y-2 border-t p-3 sm:order-1 sm:space-y-2.5 sm:border-t-0 sm:border-r sm:p-4"
            style={{ borderColor: C.border }}
          >
            {HERO_WINS.map((win) => (
              <div
                key={win.id}
                className={`rounded-lg border p-3 ${win.active ? "" : "hidden sm:block"}`}
                style={{
                  borderColor: win.active ? C.primary : C.border,
                  background: win.active
                    ? "linear-gradient(180deg, #F7FAFF 0%, #fff 100%)"
                    : "#fff",
                  boxShadow: win.active ? `0 0 0 1px ${C.primarySoft}` : undefined,
                }}
              >
                <div className="text-[11px] font-medium" style={{ color: C.subtle }}>
                  {win.repo}
                </div>
                <div className="mt-1 text-sm font-semibold leading-snug" style={{ color: C.navy }}>
                  {win.title}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {win.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: C.primarySoft, color: C.primary }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="order-1 flex flex-col gap-3 p-3 sm:order-2 sm:gap-3.5 sm:p-5">
            <div
              className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em]"
              style={{ color: C.subtle }}
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{
                  background: C.green,
                  boxShadow: "0 0 0 3px rgba(54,179,126,0.25)",
                }}
                aria-hidden
              />
              Readiness
            </div>
            <div className="flex items-end justify-between gap-3 sm:block">
              <motion.div
                key={readiness}
                initial={reduceMotion ? false : { opacity: 0.45, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl lg:text-[4rem]"
                style={{ color: C.navy, fontFamily: '"Source Serif 4", Georgia, serif', lineHeight: 1 }}
              >
                {readiness}%
              </motion.div>
              <div className="mb-1 min-w-[7rem] flex-1 sm:mb-0 sm:mt-3 sm:min-w-0 sm:flex-none">
                <div className="h-2 overflow-hidden rounded" style={{ background: "#EBECF0" }}>
                  <motion.div
                    className="h-full rounded"
                    initial={reduceMotion ? false : { width: `${Math.max(0, targetReadiness - 4)}%` }}
                    animate={{ width: `${readiness}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      background: `linear-gradient(90deg, ${C.primary}, ${C.primaryHover})`,
                    }}
                  />
                </div>
              </div>
            </div>
            <div
              className="rounded-md border px-2.5 py-2 text-xs leading-snug sm:py-2.5"
              style={{ borderColor: "#ABF5D1", background: C.greenSoft, color: C.slate }}
            >
              <strong style={{ color: C.navy }}>Mapped just now:</strong> latency win → System Design
            </div>
            <p className="hidden text-[11px] leading-snug sm:block" style={{ color: C.subtle }}>
              Wins you save each week. Auto-capture from tools is on the roadmap.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Full app shell + dashboard - mirrors the signed-in Dashboard view */
export function LandingDashboardPreview({
  className = "",
  variant = "full",
}: {
  className?: string;
  /** Hero uses living split-poster product surface */
  variant?: "hero" | "full";
}) {
  if (variant === "hero") {
    return <LandingHeroBridgePreview className={className} />;
  }

  return (
    <div className={`relative ${className}`}>
      <div
        className="relative overflow-hidden border bg-white shadow-sm"
        style={{ borderColor: C.border, borderRadius: 12 }}
      >
        <div className="flex">
          <PreviewSidebar />
          <div className="flex min-w-0 flex-1 flex-col" style={{ background: C.bg }}>
            <PreviewTopHeader />
            <PreviewDashboardBody />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Report export preview - mirrors Reviews & Reports layout */
export function LandingReportPreview({ className = "" }: { className?: string }) {
  const deltas = [
    { name: "System Design", from: 2.5, to: 3.25 },
    { name: "Delivery", from: 3.0, to: 3.5 },
    { name: "Leadership", from: 2.0, to: 2.75 },
    { name: "Communication", from: 3.25, to: 3.5 },
  ];

  return (
    <div className={`relative ${className}`}>
      <div className="relative overflow-hidden border bg-white shadow-sm" style={{ borderColor: C.border, borderRadius: 12 }}>
        <div
          className="flex items-center justify-between border-b px-5 py-3"
          style={{ borderColor: C.border, background: "#fff" }}
        >
          <div className="flex items-center gap-2">
            <BrandMark size={22} />
            <span className="text-sm font-bold" style={{ color: C.navy }}>
              Reviews & Reports
            </span>
          </div>
          <div className="flex gap-2">
            <span
              className={`${glass.inset} inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold`}
              style={{ color: C.slate }}
            >
              <ClipboardList size={12} />
              Copy Share Link
            </span>
            <span
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold text-white"
              style={{ background: C.primary }}
            >
              <Download size={12} />
              Export to PDF
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6" style={{ background: "rgba(250,251,252,0.45)" }}>
          <div className={`${glass.card} p-6`}>
            <div className="text-sm font-semibold" style={{ color: C.subtle }}>
              Evitrace Performance Report
            </div>
            <div className="mt-3 space-y-1 text-sm" style={{ color: C.slate }}>
              <div>
                Engineer: <span style={{ color: C.navy, fontWeight: 600 }}>Jordan Mills</span>
                {"  |  "}Role: L3 Engineer{"  |  "}Target: L4 Senior Engineer
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar size={14} style={{ color: C.subtle }} />
                Period: H2 2026 · Finalized Dec 15, 2026
              </div>
            </div>
            <div className="mt-6 border-t pt-6" style={{ borderColor: C.border }}>
              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: C.navy }}>
                <Target size={16} style={{ color: C.primary }} />
                Executive Summary
              </div>
              <p className="mt-3 text-[15px] leading-relaxed" style={{ color: C.slate }}>
                Based on your logged milestones, your core operational strengths are demonstrated within{" "}
                <span style={{ color: C.navy, fontWeight: 600 }}>System Design and Delivery</span>, while
                your primary expansion opportunities sit within{" "}
                <span style={{ color: C.navy, fontWeight: 600 }}>Leadership</span>. Current readiness
                remains <span style={{ color: C.primary, fontWeight: 700 }}>72%</span> with 5 verified
                evidence items.
              </p>
            </div>
            <div className="mt-8 border-t pt-6" style={{ borderColor: C.border }}>
              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: C.navy }}>
                <TrendingUp size={16} style={{ color: C.primary }} />
                Competency Delta
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {deltas.map((d) => {
                  const pct = Math.round(((d.to - d.from) / d.from) * 100);
                  const width = Math.min(100, (d.to / 4) * 100);
                  return (
                    <div key={d.name}>
                      <div className="mb-1.5 flex items-baseline justify-between">
                        <div className="text-sm font-semibold" style={{ color: C.navy }}>
                          {d.name}
                        </div>
                        <div className="text-xs font-medium" style={{ color: C.slate }}>
                          {d.from.toFixed(2)} → {d.to.toFixed(2)}{" "}
                          <span style={{ color: C.green, fontWeight: 700 }}>+{pct}%</span>
                        </div>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full" style={{ background: "#EBECF0" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${width}%`, background: C.green }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compact skills-preview - mirrors Promotion Readiness view */
export function LandingLadderPreview({ className = "" }: { className?: string }) {
  const { currentLevel, targetLevel, readiness, topStrength, primaryGap, competencies } =
    PREVIEW_LADDER;

  return (
    <div className={`relative ${className}`}>
      <div className="relative overflow-hidden border bg-white shadow-sm" style={{ borderColor: C.border, borderRadius: 12 }}>
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: C.border, background: "#fff" }}
        >
          <div className="flex items-center gap-2">
            <BrandMark size={22} />
            <div>
              <div className="text-sm font-bold" style={{ color: C.navy }}>
                Promotion Readiness
              </div>
              <div className="text-[11px]" style={{ color: C.subtle }}>
                Skills for your next level
              </div>
            </div>
          </div>
          <div
            className={`${glass.inset} inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold`}
            style={{ color: C.slate }}
          >
            <span style={{ color: C.navy }}>{currentLevel}</span>
            <ChevronRight size={12} style={{ color: C.subtle }} />
            <span style={{ color: C.primary }}>{targetLevel}</span>
          </div>
        </div>

        <div className="p-5 sm:p-6" style={{ background: "rgba(250,251,252,0.45)" }}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={`${glass.card} p-4`}>
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: C.subtle }}>
                Overall Readiness
              </div>
              <div className="mt-1.5 text-2xl font-bold tracking-tight" style={{ color: C.navy }}>
                {readiness}%
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "#EBECF0" }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${readiness}%`, background: C.green }}
                />
              </div>
            </div>
            <div className={`${glass.card} p-4`}>
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: C.subtle }}>
                  Top Strength
                </div>
                <Award size={16} style={{ color: C.green }} />
              </div>
              <div className="mt-1.5 truncate text-base font-bold" style={{ color: C.navy }}>
                {topStrength.name}
              </div>
              <div className="mt-0.5 text-xs tabular-nums" style={{ color: C.subtle }}>
                {topStrength.score.toFixed(2)} / 4
              </div>
            </div>
            <div className={`${glass.card} p-4`}>
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: C.subtle }}>
                  Primary Gap
                </div>
                <AlertTriangle size={16} style={{ color: C.red }} />
              </div>
              <div className="mt-1.5 truncate text-base font-bold" style={{ color: C.navy }}>
                {primaryGap.name}
              </div>
              <div className="mt-0.5 text-xs tabular-nums" style={{ color: C.subtle }}>
                {primaryGap.score.toFixed(2)} / 4
              </div>
            </div>
          </div>

          <div className={`${glass.card} mt-4 p-5`}>
            <PreviewSectionHeader
              title="Skills for your next level"
              sub="Current scores vs. L4 target. Gaps highlighted."
            />
            <div className="mt-4 space-y-4">
              {competencies.map((c) => (
                <PreviewCompetencyBar key={c.name} {...c} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compact saved-wins crop for the Capture section (mobile-first). */
export function LandingInboxPreview({ className = "" }: { className?: string }) {
  const wins = [
    {
      id: "w1",
      source: "GitHub",
      title: "Cut checkout p95 latency 38%",
      skills: ["System Design", "Ownership"],
      when: "Today",
    },
    {
      id: "w2",
      source: "PagerDuty",
      title: "Led SEV-2 cache stampede response",
      skills: ["Delivery", "Leadership"],
      when: "This week",
    },
    {
      id: "w3",
      source: "1:1",
      title: "Mentored two engineers through design review",
      skills: ["Mentorship"],
      when: "May 12",
    },
  ] as const;

  return (
    <div className={`w-full min-w-0 max-w-full ${className}`}>
      <div
        className="w-full min-w-0 overflow-hidden border bg-white shadow-sm"
        style={{ borderColor: C.border, borderRadius: 10 }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4 sm:py-3"
          style={{ borderColor: C.border, background: "#F4F5F7" }}
        >
          <div className="min-w-0">
            <div className="text-sm font-bold" style={{ color: C.navy }}>
              Saved wins
            </div>
            <div className="mt-0.5 text-[11px] leading-snug sm:text-xs" style={{ color: C.subtle }}>
              Map each win to skills for your next level
            </div>
          </div>
          <Badge tone="warning" icon={<AlertCircle size={12} />}>
            3 this week
          </Badge>
        </div>

        <ul className="divide-y" style={{ borderColor: C.border }}>
          {wins.map((win, i) => (
            <li
              key={win.id}
              className={`flex items-start gap-2.5 px-3 py-3 sm:gap-3 sm:px-4 sm:py-3.5 ${i > 1 ? "hidden sm:flex" : ""}`}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md sm:h-9 sm:w-9"
                style={{ background: "#F4F5F7", color: C.slate }}
              >
                <SourceIcon source={win.source} size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]" style={{ color: C.subtle }}>
                  <span className="font-semibold uppercase tracking-wide">{win.source}</span>
                  <span aria-hidden>·</span>
                  <span>{win.when}</span>
                </div>
                <p
                  className="mt-0.5 text-sm font-semibold leading-snug break-words"
                  style={{ color: C.navy }}
                >
                  {win.title}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {win.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: C.primarySoft, color: C.primary }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div
          className="border-t px-3 py-2.5 text-[11px] leading-snug sm:px-4"
          style={{ borderColor: C.border, background: C.bg, color: C.subtle }}
        >
          Auto-capture from tools is on the roadmap. Today you save wins in under 2 minutes.
        </div>
      </div>
    </div>
  );
}
