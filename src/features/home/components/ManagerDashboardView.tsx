import React, { useMemo, useState } from "react";
import { ArrowRight, Calendar, Search, ShieldAlert, Users } from "lucide-react";

import type { ManagerTeamOverviewItem } from "@/lib/api/manager-invites.functions";
import {
  formatWorkspaceActivityStatus,
  getWorkspaceMemberInitials,
} from "@/features/home/shell/home-route-view-model";
import { Badge, C, Card } from "@/features/home/shared/ui-kit";
import { ListPager } from "@/components/ui/list-pager";
import { usePagination } from "@/hooks/use-pagination";
import { TeamSharePanel } from "@/features/home/components/TeamSharePanel";

type ManagedEngineerLite = {
  id: string;
};

export function deriveEngineerStatus(engineer: ManagerTeamOverviewItem): {
  label: string;
  tone: "success" | "warning" | "neutral";
} {
  if (engineer.promotionReadinessIndex >= 70) {
    return { label: "Calibration ready", tone: "success" };
  }
  if (engineer.pendingReviewsCount > 0) {
    return { label: "Needs review", tone: "warning" };
  }
  return { label: "Tracking", tone: "neutral" };
}

export function ManagerDashboardView({
  linkedEngineers,
  teamOverview,
  isLoading,
  isError,
  onInspectEngineer,
  reportEngineerIds = [],
}: {
  linkedEngineers: ManagedEngineerLite[];
  teamOverview: ManagerTeamOverviewItem[];
  isLoading: boolean;
  isError: boolean;
  onInspectEngineer: (engineerId: string) => void;
  reportEngineerIds?: string[];
}) {
  const [query, setQuery] = useState("");

  const pendingReviewLogs = useMemo(
    () =>
      teamOverview.reduce((sum, engineer) => sum + Math.max(engineer.pendingReviewsCount, 0), 0),
    [teamOverview],
  );
  const reportsNeedingAttention = useMemo(
    () => teamOverview.filter((engineer) => engineer.pendingReviewsCount > 0).length,
    [teamOverview],
  );
  const calibrationReadyCount = useMemo(
    () => teamOverview.filter((engineer) => engineer.promotionReadinessIndex >= 70).length,
    [teamOverview],
  );

  const overviewById = useMemo(() => {
    const map = new Map<string, ManagerTeamOverviewItem>();
    teamOverview.forEach((item) => map.set(item.engineerId, item));
    return map;
  }, [teamOverview]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRows = useMemo(() => {
    const rows =
      teamOverview.length > 0
        ? teamOverview
        : linkedEngineers.map(
            (engineer) =>
              ({
                engineerId: engineer.id,
                fullName: "Connected Engineer",
                currentTitle: null,
                avatarUrl: null,
                pendingReviewsCount: 0,
                lastActivityAt: null,
                completedObjectivesCount: 0,
                totalObjectivesCount: 0,
                promotionReadinessIndex: 0,
                relationshipStatus: "active" as const,
              }) satisfies ManagerTeamOverviewItem,
          );

    if (!normalizedQuery) return rows;
    return rows.filter((row) => {
      const name = row.fullName.toLowerCase();
      const title = (row.currentTitle ?? "").toLowerCase();
      return name.includes(normalizedQuery) || title.includes(normalizedQuery);
    });
  }, [linkedEngineers, normalizedQuery, teamOverview]);

  const reportsPagination = usePagination(filteredRows, {
    initialPageSize: 10,
    resetKey: normalizedQuery,
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<ShieldAlert size={18} />}
          label="Pending reviews"
          value={String(pendingReviewLogs)}
          helperText="Evidence and objective items waiting across your reports."
          tone="warning"
        />
        <StatCard
          icon={<Users size={18} />}
          label="Reports needing attention"
          value={String(reportsNeedingAttention)}
          helperText="Engineers with at least one item still awaiting review."
          tone="info"
        />
        <StatCard
          icon={<Calendar size={18} />}
          label="Calibration ready"
          value={String(calibrationReadyCount)}
          helperText="Reports at or above the readiness threshold."
          tone="success"
        />
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-bold" style={{ color: C.navy }}>
              Direct reports
            </div>
            <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
              Open a workspace to review evidence, objectives, and readiness.
            </div>
          </div>
          <Badge tone="neutral">{linkedEngineers.length} total</Badge>
        </div>

        <div className="relative mt-4">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: C.subtle }}
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or title"
            className="h-9 w-full rounded-md border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2"
            style={{ borderColor: C.border, color: C.navy }}
          />
        </div>

        {linkedEngineers.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <Users size={28} className="mx-auto" style={{ color: C.subtle }} />
            <p className="text-sm font-semibold" style={{ color: C.navy }}>
              No engineers linked yet
            </p>
            <p className="text-xs max-w-sm mx-auto" style={{ color: C.subtle }}>
              Ask a report to send you a manager invite link from their Settings Team page.
            </p>
          </div>
        ) : isLoading ? (
          <div className="py-8 text-center text-sm" style={{ color: C.subtle }}>
            Loading team overview...
          </div>
        ) : isError ? (
          <div className="py-8 text-center text-sm" style={{ color: C.subtle }}>
            Team connection is active, but detailed metrics are still syncing.
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-8 text-center text-sm" style={{ color: C.subtle }}>
            No matching reports for that search.
          </div>
        ) : (
          <ul className="mt-3 divide-y" style={{ borderColor: C.border }}>
            {reportsPagination.pageItems.map((engineer) => {
              const resolved = overviewById.get(engineer.engineerId) ?? engineer;
              const status = deriveEngineerStatus(resolved);
              const initials = getWorkspaceMemberInitials(resolved.fullName);
              return (
                <li key={resolved.engineerId}>
                  <button
                    type="button"
                    onClick={() => onInspectEngineer(resolved.engineerId)}
                    className="w-full flex items-center gap-3 py-3 px-1 text-left rounded-lg hover:bg-[var(--ev-muted)] transition-colors"
                  >
                    {resolved.avatarUrl ? (
                      <img
                        src={resolved.avatarUrl}
                        alt=""
                        className="w-9 h-9 rounded-full object-cover shrink-0 border"
                        style={{ borderColor: C.border }}
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: C.primarySoft, color: C.primary }}
                      >
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold truncate" style={{ color: C.navy }}>
                          {resolved.fullName}
                        </span>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </div>
                      <div className="mt-0.5 text-xs truncate" style={{ color: C.subtle }}>
                        {resolved.currentTitle?.trim() || "Software Engineer"}
                        {" · "}
                        {formatWorkspaceActivityStatus(resolved.lastActivityAt)}
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                      style={{ color: C.primary }}
                    >
                      Open workspace
                      <ArrowRight size={14} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <ListPager
          page={reportsPagination.page}
          totalPages={reportsPagination.totalPages}
          totalItems={reportsPagination.totalItems}
          pageSize={reportsPagination.pageSize}
          startIndex={reportsPagination.startIndex}
          endIndex={reportsPagination.endIndex}
          onPageChange={reportsPagination.setPage}
          className="mt-3 -mx-5 -mb-5"
        />
      </Card>

      <TeamSharePanel mode="manager" reportEngineerIds={reportEngineerIds} />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  helperText,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helperText?: string;
  tone: "info" | "success" | "warning";
}) {
  const toneMap = {
    info: { bg: C.primarySoft, fg: C.primary },
    success: { bg: C.greenSoft, fg: "var(--ev-green-ink)" },
    warning: { bg: C.amberSoft, fg: "var(--ev-amber-ink)" },
  } as const;
  const t = toneMap[tone];
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold " style={{ color: C.subtle }}>
          {label}
        </div>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: t.bg, color: t.fg }}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 text-3xl font-bold tracking-tight" style={{ color: C.navy }}>
        {value}
      </div>
      {helperText && (
        <div className="text-xs mt-1 leading-snug" style={{ color: C.subtle }}>
          {helperText}
        </div>
      )}
    </Card>
  );
}
