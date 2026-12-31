import React, { useMemo, useState } from "react";
import type { InboxItem } from "@/lib/api/mappers";
import { useDashboardStats, type WeeklyActivity } from "@/lib/api/dashboard";
import type { EvidenceRecord, Objective } from "@/features/home/shared/models";
import { C, Card, SourceIcon } from "@/features/home/shared/ui-kit";
import { formatDisplayDate } from "@/features/home/shared/formatters";
import {
  CalendarBlank,
  CaretRight,
  CheckCircle,
  ClockCounterClockwise,
  Flame,
  HourglassMedium,
  Stack,
  Target,
  Tray,
} from "@phosphor-icons/react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";

type InboxViewItem = InboxItem & { isSample?: boolean };

export function DashboardView({
  workspaceUserId,
  inbox,
  showSampleData,
  dismissedSampleInboxIds,
  onOpenInbox,
  onOpenObjective,
  onOpenEvidence,
  activationSlot,
  pinnedSlot,
}: {
  workspaceUserId: string;
  inbox: InboxItem[];
  showSampleData: boolean;
  dismissedSampleInboxIds: string[];
  onOpenInbox: (item: InboxViewItem) => void;
  onOpenObjective: (o: Objective) => void;
  onOpenEvidence: (e: EvidenceRecord) => void;
  activationSlot?: React.ReactNode;
  pinnedSlot?: React.ReactNode;
}) {
  const stats = useDashboardStats(workspaceUserId, { showSamples: showSampleData });
  const [panel, setPanel] = useState<"inbox" | "recent">("inbox");
  const dashboardInbox = useMemo(() => {
    const live: InboxViewItem[] = inbox.map((item) => ({ ...item, isSample: false }));
    if (!showSampleData) return live;
    const samples = [
      {
        id: "SAMPLE-INBOX-RFC-01",
        source: "Confluence",
        icon: null,
        title: "Draft RFC needs competency mapping: checkout resiliency failover strategy",
        suggestion: ["System Design", "Communication"],
        when: "Sample",
        isSample: true,
      },
      {
        id: "SAMPLE-INBOX-QUERY-02",
        source: "GitHub",
        icon: null,
        title: "Merged optimization PR: removed N+1 query bottleneck on order timeline endpoint",
        suggestion: ["Code Quality", "Analytical Thinking"],
        when: "Sample",
        isSample: true,
      },
    ] satisfies InboxViewItem[];
    if (live.length >= 2) return live;
    const used = new Set(live.map((item) => item.id));
    const dismissed = new Set(dismissedSampleInboxIds);
    const filler = samples
      .filter((item) => !used.has(item.id) && !dismissed.has(item.id))
      .slice(0, 2 - live.length);
    return [...live, ...filler];
  }, [inbox, showSampleData, dismissedSampleInboxIds]);
  const [visibleInboxCount, setVisibleInboxCount] = useState(10);
  const active = stats.focusAreas;
  const recentEvidence = stats.recentEvidence;
  function relativeDate(dateStr: string) {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return formatDisplayDate(dateStr);
  }
  const pendingBreakdown = [
    { label: "evidence", count: stats.pendingEvidenceCount },
    {
      label: stats.pendingObjectivesCount === 1 ? "objective" : "objectives",
      count: stats.pendingObjectivesCount,
    },
    { label: "peer feedback", count: stats.pendingPeerFeedbackCount },
  ]
    .filter((item) => item.count > 0)
    .map((item) => `${item.count} ${item.label}`)
    .join(", ");

  return (
    <div className="space-y-5">
      {activationSlot}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-[1fr_1fr_1fr_1.5fr]">
        <StatCard
          icon={<Stack size={18} weight="fill" />}
          color="var(--ev-logo-violet)"
          label="Saved this quarter"
          value={String(stats.evidenceThisQuarter)}
          helperText="Pieces of evidence"
        />
        <StatCard
          icon={<Flame size={18} weight="fill" />}
          color="var(--ev-logo-orange)"
          label="Current streak"
          value={stats.streak === 1 ? "1 week" : `${stats.streak} weeks`}
          helperText="Weeks in a row with a save"
        />
        <StatCard
          icon={<HourglassMedium size={18} weight="fill" />}
          color="var(--ev-logo-blue)"
          label="Waiting on manager"
          value={String(stats.pendingReviewCount)}
          helperText={pendingBreakdown || "Nothing waiting for sign-off"}
        />
        <ActivityCard weeks={stats.weeklyActivity} />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <SegmentedTabs
            variant="underline"
            label="Your work"
            value={panel}
            onChange={setPanel}
            className="px-5"
            items={[
              {
                id: "inbox",
                label: "Inbox",
                icon: <Tray size={17} weight={panel === "inbox" ? "fill" : "regular"} />,
                count: dashboardInbox.length,
              },
              {
                id: "recent",
                label: "Recent evidence",
                icon: (
                  <ClockCounterClockwise
                    size={17}
                    weight={panel === "recent" ? "bold" : "regular"}
                  />
                ),
              },
            ]}
          />
          <div
            role="tabpanel"
            aria-label={panel === "inbox" ? "Inbox" : "Recent evidence"}
            className="divide-y"
          >
            {panel === "inbox" ? (
              dashboardInbox.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle size={26} weight="fill" style={{ color: C.green }} />}
                  text="All caught up. New work from your connected tools will show here."
                />
              ) : (
                <>
                  {dashboardInbox.slice(0, visibleInboxCount).map((it) => (
                    <InboxRow
                      key={it.id}
                      item={it}
                      isSample={Boolean(it.isSample)}
                      onOpen={() => onOpenInbox(it)}
                    />
                  ))}
                  {dashboardInbox.length > visibleInboxCount && (
                    <div className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setVisibleInboxCount((count) => count + 10)}
                        className="w-full rounded-md border py-2 text-xs font-medium transition-colors hover:bg-[var(--ev-bg)]"
                        style={{ borderColor: C.border, color: C.navy }}
                      >
                        Show more ({dashboardInbox.length - visibleInboxCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              )
            ) : recentEvidence.length === 0 ? (
              <EmptyState
                icon={<Stack size={26} />}
                text="Nothing saved yet. Capture a win and it will show here."
              />
            ) : (
              recentEvidence.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onOpenEvidence(ev)}
                  className="flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[var(--ev-bg)]"
                >
                  <IconTile>
                    <Stack size={17} />
                  </IconTile>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">{ev.title}</div>
                    <div className="mt-1 truncate text-xs text-muted-foreground">
                      {ev.category} · {relativeDate(ev.date)}
                      {ev.isSample ? " · Sample" : ""}
                    </div>
                  </div>
                  <CaretRight size={14} className="shrink-0 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex h-12 items-center gap-2 border-b px-5 text-sm font-semibold text-foreground">
            <Target size={17} weight="fill" style={{ color: "var(--ev-logo-pink)" }} />
            Focus areas
          </div>
          <div className="divide-y">
            {active.length === 0 && (
              <EmptyState
                icon={<Target size={26} />}
                text="No objectives in progress. Start one to see it here."
              />
            )}
            {active.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onOpenObjective(o)}
                className="block w-full px-5 py-4 text-left transition-colors hover:bg-[var(--ev-bg)]"
              >
                <div className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                  {o.title}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarBlank size={13} />
                  Due {formatDisplayDate(o.due)}
                  {o.isSample ? " · Sample" : ""}
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {pinnedSlot}
    </div>
  );
}

function StatCard({
  icon,
  color,
  label,
  value,
  helperText,
}: {
  icon: React.ReactNode;
  color: string;
  label: string;
  value: string;
  helperText: string;
}) {
  return (
    <Card className="flex items-center justify-between gap-3 px-5 py-3.5 sm:block sm:p-5">
      <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--ev-slate)]">
        <span style={{ color }}>{icon}</span>
        {label}
      </div>
      <div className="font-display text-2xl font-normal sm:mt-4 sm:text-[34px] leading-none tracking-[-0.03em] tabular-nums text-foreground">
        {value}
      </div>
      <div className="mt-2 hidden text-xs leading-snug text-muted-foreground sm:block">
        {helperText}
      </div>
    </Card>
  );
}

function ActivityCard({ weeks }: { weeks: WeeklyActivity[] }) {
  const peak = Math.max(1, ...weeks.map((week) => week.count));
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  return (
    <Card className="flex flex-col p-5 sm:col-span-3 xl:col-span-1">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="text-[13px] font-medium text-[var(--ev-slate)]">Saved per week</div>
        <div className="text-xs text-muted-foreground">Last {weeks.length} weeks</div>
      </div>
      <div
        role="img"
        aria-label={`${total} saved over the last ${weeks.length} weeks`}
        className="mt-auto flex h-14 items-end gap-1.5"
      >
        {weeks.map((week, index) => (
          <div
            key={week.weekStart}
            title={`Week of ${formatDisplayDate(week.weekStart)}: ${week.count}`}
            className="flex-1 rounded-[3px]"
            style={{
              height: week.count === 0 ? 4 : `${Math.max(14, (week.count / peak) * 100)}%`,
              background:
                week.count === 0
                  ? "var(--ev-muted-strong)"
                  : index === weeks.length - 1
                    ? "var(--ev-logo-violet)"
                    : "var(--ev-accent-line)",
            }}
          />
        ))}
      </div>
    </Card>
  );
}

function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[var(--ev-slate)]">
      {children}
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-6 py-10 text-center text-sm text-muted-foreground">
      {icon}
      <p className="max-w-[34ch]">{text}</p>
    </div>
  );
}

function InboxRow({
  item,
  onOpen,
  isSample,
}: {
  item: InboxItem;
  onOpen?: () => void;
  isSample?: boolean;
}) {
  const safeItem = item ?? ({} as Partial<InboxItem>);
  const canOpen = Boolean(
    onOpen && typeof safeItem.id === "string" && safeItem.id.trim().length > 0,
  );
  const sourceLabel = safeItem.source || "Unknown source";
  const timeLabel = isSample ? "Sample" : safeItem.when || "Unknown time";
  const suggestions = Array.isArray(safeItem.suggestion) ? safeItem.suggestion.filter(Boolean) : [];

  return (
    <button
      type="button"
      onClick={canOpen ? onOpen : undefined}
      disabled={!canOpen}
      className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[var(--ev-bg)] disabled:cursor-default disabled:hover:bg-transparent"
    >
      <IconTile>
        <SourceIcon source={sourceLabel} size={17} />
      </IconTile>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
          {safeItem.title || "Untitled action"}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {sourceLabel} · {timeLabel}
        </div>
        {suggestions.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Suggested skills</span>
            {suggestions.map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-[var(--ev-accent-soft)] px-2 py-0.5 font-medium text-[var(--ev-accent)]"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>
      {!isSample && (
        <span className="flex shrink-0 items-center gap-1 self-center text-xs font-semibold text-[var(--ev-accent)]">
          Review
          <CaretRight size={13} weight="bold" />
        </span>
      )}
    </button>
  );
}
