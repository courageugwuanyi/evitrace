import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useFramework } from "@/context/FrameworkContext";
import { C, Card, GhostBtn, PrimaryBtn, SecondaryBtn } from "@/features/home/shared/ui-kit";
import {
  DEFAULT_EFFECTIVENESS_WEIGHT,
  EFFECTIVENESS_SCALE,
  type FrameworkCategoryMap,
  buildFrameworkCategoryMapFromContext,
  normalizeCategoryName,
  resolveCategoryFromFramework,
} from "@/features/home/shared/framework-taxonomy";
import { formatDisplayDate } from "@/features/home/shared/formatters";
import {
  type Assessment,
  type AssessmentWizardDraft,
  deriveRadarData,
  getHistoricalQuestionScores,
  calculateScoreDelta,
} from "@/features/home/assessment/assessment-domain";
import type { EvidenceRecord, Objective } from "@/features/home/shared/models";
import {
  Info,
  ClipboardList,
  Trash2,
  History,
  Award,
  AlertTriangle,
  UserCheck,
  Radar as RadarIcon,
  BarChartHorizontal,
  Plus,
  ChevronDown,
  MoreHorizontal,
} from "lucide-react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip as RTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const splitRadarLabelIntoLines = (label: string, maxLineLength = 16): [string] | [string, string] => {
  const words = label.split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) return [""];
  if (words.length === 1) {
    const word = words[0];
    if (word.length <= maxLineLength) return [word];
    return [word.slice(0, maxLineLength), word.slice(maxLineLength, maxLineLength * 2)];
  }

  let lineOne = "";
  let lineTwo = "";
  for (const word of words) {
    const candidate = lineOne ? `${lineOne} ${word}` : word;
    if (!lineTwo && candidate.length <= maxLineLength) {
      lineOne = candidate;
      continue;
    }
    lineTwo = lineTwo ? `${lineTwo} ${word}` : word;
  }

  if (!lineTwo) return [lineOne];
  if (lineTwo.length > maxLineLength) {
    return [lineOne, `${lineTwo.slice(0, maxLineLength - 1)}…`];
  }
  return [lineOne, lineTwo];
};

const CustomRadarTick = (props: any) => {
  const { x, y, payload, cx, cy } = props;
  const value = payload?.value ?? "";
  const fullLabel = String(value);
  const labelLines = splitRadarLabelIntoLines(fullLabel);

  let textAnchor: "start" | "middle" | "end" = "middle";
  if (x > cx + 10) textAnchor = "start";
  if (x < cx - 10) textAnchor = "end";

  return (
    <g transform={`translate(${x}, ${y})`}>
      <title>{fullLabel}</title>
      <text
        textAnchor={textAnchor}
        fill="#4b5563"
        fontSize={11}
        className="font-medium cursor-help"
        style={{ pointerEvents: "all" }}
      >
        <tspan x={0} dy={labelLines.length > 1 ? -6 : 0}>
          {labelLines[0]}
        </tspan>
        {labelLines[1] && (
          <tspan x={0} dy={14}>
            {labelLines[1]}
          </tspan>
        )}
      </text>
    </g>
  );
};

const formatSignedValue = (value: number, suffix = "") =>
  value > 0 ? `+${value}${suffix}` : `${value}${suffix}`;

const RowActionsMenu = ({
  disabled,
  onCreateObjective,
}: {
  disabled: boolean;
  onCreateObjective: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button
        type="button"
        aria-label="Row actions"
        onClick={(event) => event.stopPropagation()}
        className="inline-flex h-8 w-8 items-center justify-center rounded border bg-white hover:bg-[#F4F5F7] transition-colors"
        style={{ borderColor: C.border, color: C.slate }}
      >
        <MoreHorizontal size={16} />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-[180px]" onClick={(e) => e.stopPropagation()}>
      <DropdownMenuItem
        disabled={disabled}
        onSelect={() => {
          if (disabled) return;
          onCreateObjective();
        }}
        className="gap-2 cursor-pointer"
      >
        <Plus size={14} />
        Create Objective
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 font-semibold ${className}`}>{children}</th>;
}

function Td({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <td className={`px-4 py-3 align-middle ${className}`} style={style}>
      {children}
    </td>
  );
}

function HierarchicalMatrix({
  data,
  latest,
  previousCompleted,
  evidence,
  objectives,
  categoryMap,
  selectedEngineerId,
  onCreateObjective,
}: {
  data: ReturnType<typeof deriveRadarData>;
  latest: Assessment | undefined;
  previousCompleted: Assessment | undefined;
  evidence: EvidenceRecord[];
  objectives: Objective[];
  categoryMap: FrameworkCategoryMap;
  selectedEngineerId: string | null;
  onCreateObjective: () => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isManagerWorkspace = Boolean(selectedEngineerId);
  const [showUnmappedHistory, setShowUnmappedHistory] = useState(false);
  const categoryEntries = useMemo(() => Object.entries(categoryMap), [categoryMap]);
  const categoryNames = useMemo(
    () => categoryEntries.map(([category]) => category),
    [categoryEntries],
  );

  const changeLozenge = (delta: number) =>
    delta > 0
      ? "bg-green-100 text-green-800"
      : delta < 0
        ? "bg-red-100 text-red-800"
        : "bg-slate-100 text-slate-800";

  const gapLozenge = (gap: number) =>
    gap <= 0
      ? "bg-green-100 text-green-800"
      : gap >= 1
        ? "bg-red-100 text-red-800"
        : gap >= 0.5
          ? "bg-amber-100 text-amber-800"
          : "bg-slate-100 text-slate-800";

  const calculateProgressTowardsTarget = (previous: number, current: number, target: number) => {
    const remainingGap = target - previous;
    if (Math.abs(remainingGap) < 0.001) {
      return current === target ? 100 : 0;
    }
    return +(((current - previous) / remainingGap) * 100).toFixed(1);
  };

  const unmappedHistory = useMemo(() => {
    const unmappedAssessmentCategories = (latest?.categories ?? []).filter(
      (category) =>
        !categoryNames.some(
          (activeCategory) =>
            normalizeCategoryName(activeCategory) === normalizeCategoryName(category.categoryName),
        ),
    );
    const unmappedEvidence = evidence.filter((record) => {
      const matched =
        resolveCategoryFromFramework(record.category ?? "", categoryNames) ??
        resolveCategoryFromFramework(record.competency ?? "", categoryNames);
      return !matched;
    });
    const unmappedObjectives = objectives.filter((objective) => {
      const matched = resolveCategoryFromFramework(objective.competency ?? "", categoryNames);
      return !matched;
    });
    return {
      assessmentCategories: unmappedAssessmentCategories,
      evidence: unmappedEvidence,
      objectives: unmappedObjectives,
    };
  }, [categoryNames, evidence, latest?.categories, objectives]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-sm">
        <thead style={{ background: "#F4F5F7", color: C.subtle }}>
          <tr className="text-left text-[11px] uppercase tracking-wider">
            <Th>Competency / Question</Th>
            <Th>Previous</Th>
            <Th>Current</Th>
            <Th>Delta</Th>
            <Th>Target</Th>
            <Th>Progress toward Target (%)</Th>
            <Th>Gap</Th>
            <Th>Evidence Logged</Th>
            <Th className="text-right">Action</Th>
          </tr>
        </thead>
        <tbody>
          {categoryEntries.map(([categoryName, details]) => {
            const row =
              data.find(
                (entry) =>
                  entry.competency === categoryName ||
                  normalizeCategoryName(entry.competency) === normalizeCategoryName(categoryName),
              ) ??
              data.find((entry) => resolveCategoryFromFramework(entry.competency, [categoryName]));
            const subs = details.items ?? [];
            const isOpen = !!open[categoryName];
            const subScores = subs.map((sub) =>
              getHistoricalQuestionScores(latest, categoryName, sub, previousCompleted),
            );
            const prevAvg =
              subScores.length === 0
                ? DEFAULT_EFFECTIVENESS_WEIGHT
                : +(
                    subScores.reduce((sum, score) => sum + score.previous, 0) / subScores.length
                  ).toFixed(2);
            const curAvg =
              subScores.length === 0
                ? DEFAULT_EFFECTIVENESS_WEIGHT
                : +(
                    subScores.reduce((sum, score) => sum + score.current, 0) / subScores.length
                  ).toFixed(2);
            const targetAvg =
              subScores.length === 0
                ? (row?.target ?? 4)
                : +(
                    subScores.reduce((sum, score) => sum + score.target, 0) / subScores.length
                  ).toFixed(2);
            const gapAvg = +(targetAvg - curAvg).toFixed(2);
            const delta = calculateScoreDelta(prevAvg, curAvg);
            const progressToTarget = calculateProgressTowardsTarget(prevAvg, curAvg, targetAvg);
            const evidenceCount = evidence.filter((record) => {
              const matchedCategory =
                resolveCategoryFromFramework(record.category ?? "", categoryNames) ??
                resolveCategoryFromFramework(record.competency ?? "", categoryNames);
              return matchedCategory === categoryName;
            }).length;
            return (
              <React.Fragment key={categoryName}>
                <tr
                  className="border-t hover:bg-[#FAFBFC] transition-colors cursor-pointer"
                  style={{ borderColor: C.border }}
                  onClick={() => setOpen((s) => ({ ...s, [categoryName]: !s[categoryName] }))}
                >
                  <Td className="font-semibold" style={{ color: C.navy }}>
                    <span className="inline-flex items-start gap-2">
                      <motion.span
                        className="mt-0.5 shrink-0"
                        animate={{ rotate: isOpen ? 0 : -90 }}
                        transition={{ duration: 0.15 }}
                      >
                        <ChevronDown size={14} style={{ color: C.subtle }} />
                      </motion.span>
                      <span className="min-w-0">{categoryName}</span>
                    </span>
                  </Td>
                  <Td style={{ color: C.slate }}>{prevAvg.toFixed(2)}</Td>
                  <Td style={{ color: C.navy, fontWeight: 600 }}>{curAvg.toFixed(2)}</Td>
                  <Td>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${changeLozenge(delta)}`}
                    >
                      {formatSignedValue(delta)}
                    </span>
                  </Td>
                  <Td style={{ color: C.slate }}>{targetAvg.toFixed(2)}</Td>
                  <Td style={{ color: C.navy, fontWeight: 600 }}>
                    {formatSignedValue(progressToTarget, "%")}
                  </Td>
                  <Td>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${gapLozenge(gapAvg)}`}
                    >
                      {gapAvg > 0 ? `+${gapAvg}` : `${gapAvg}`}
                    </span>
                  </Td>
                  <Td style={{ color: C.navy, fontWeight: 600 }}>{evidenceCount}</Td>
                  <Td className="text-right">
                    <RowActionsMenu
                      disabled={isManagerWorkspace}
                      onCreateObjective={onCreateObjective}
                    />
                  </Td>
                </tr>
                {isOpen &&
                  subs.map((sub) => {
                    const historical = getHistoricalQuestionScores(
                      latest,
                      categoryName,
                      sub,
                      previousCompleted,
                    );
                    const prev = historical.previous;
                    const cur = historical.current;
                    const tgt = historical.target;
                    const scale = EFFECTIVENESS_SCALE[Math.max(0, Math.min(4, cur - 1))];
                    const subGap = +(tgt - cur).toFixed(2);
                    const subDelta = calculateScoreDelta(prev, cur);
                    const subProgress = calculateProgressTowardsTarget(prev, cur, tgt);
                    return (
                      <tr
                        key={categoryName + sub}
                        className="border-t bg-[#FAFBFC] hover:bg-[#F4F5F7] transition-colors"
                        style={{ borderColor: C.border }}
                      >
                        <Td className="pl-12" style={{ color: C.slate }}>
                          <div className="text-[13px] leading-snug" style={{ color: C.navy }}>
                            {sub}
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: C.subtle }}>
                            Score: {cur} - {scale.label}
                          </div>
                        </Td>
                        <Td style={{ color: C.slate }}>{prev.toFixed(2)}</Td>
                        <Td style={{ color: C.navy, fontWeight: 600 }}>{cur}</Td>
                        <Td>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${changeLozenge(subDelta)}`}
                          >
                            {formatSignedValue(subDelta)}
                          </span>
                        </Td>
                        <Td style={{ color: C.slate }}>{tgt}</Td>
                        <Td style={{ color: C.navy, fontWeight: 600 }}>
                          {formatSignedValue(subProgress, "%")}
                        </Td>
                        <Td>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${gapLozenge(subGap)}`}
                          >
                            {subGap > 0 ? `+${subGap}` : `${subGap}`}
                          </span>
                        </Td>
                        <Td style={{ color: C.subtle }}>-</Td>
                        <Td className="text-right">
                          <RowActionsMenu
                            disabled={isManagerWorkspace}
                            onCreateObjective={onCreateObjective}
                          />
                        </Td>
                      </tr>
                    );
                  })}
              </React.Fragment>
            );
          })}
          {(unmappedHistory.assessmentCategories.length > 0 ||
            unmappedHistory.evidence.length > 0 ||
            unmappedHistory.objectives.length > 0) && (
            <>
              <tr className="border-t" style={{ borderColor: C.border, background: "#FFF8E6" }}>
                <Td className="font-semibold" style={{ color: C.navy }}>
                  <button
                    type="button"
                    onClick={() => setShowUnmappedHistory((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-left"
                  >
                    <ChevronDown
                      size={14}
                      style={{ transform: showUnmappedHistory ? "rotate(0deg)" : "rotate(-90deg)" }}
                    />
                    Unmapped History
                    <span
                      title="These records were saved under a competency that is not in your active framework, usually after you switched or edited it. They stay here for reference and do not count toward your current scores or gap analysis."
                      className="inline-flex"
                    >
                      <Info size={13} className="shrink-0" style={{ color: C.subtle }} />
                    </span>
                  </button>
                </Td>
                <td className="px-4 py-3 align-middle" colSpan={8} style={{ color: C.subtle }}>
                  Saved under a competency that is not in your active framework, usually after you
                  switched or edited it. Kept for reference, and not counted toward your current
                  scores or gap analysis.
                </td>
              </tr>
              {showUnmappedHistory &&
                unmappedHistory.assessmentCategories.map((category) => (
                  <tr
                    key={`unmapped-${category.categoryName}`}
                    className="border-t bg-[#FFFDF5]"
                    style={{ borderColor: C.border }}
                  >
                    <Td className="pl-12" style={{ color: C.navy }}>
                      {category.categoryName}
                    </Td>
                    <Td style={{ color: C.slate }}>-</Td>
                    <Td style={{ color: C.slate }}>{category.categoryCurrentAvg.toFixed(2)}</Td>
                    <Td style={{ color: C.slate }}>-</Td>
                    <Td style={{ color: C.slate }}>{category.categoryTarget.toFixed(2)}</Td>
                    <Td style={{ color: C.slate }}>-</Td>
                    <Td style={{ color: C.slate }}>
                      {(category.categoryTarget - category.categoryCurrentAvg).toFixed(2)}
                    </Td>
                    <Td style={{ color: C.slate }}>
                      {
                        unmappedHistory.evidence.filter((record) =>
                          normalizeCategoryName(
                            record.category ?? record.competency ?? "",
                          ).includes(normalizeCategoryName(category.categoryName)),
                        ).length
                      }
                    </Td>
                    <Td className="text-right" style={{ color: C.subtle }}>
                      -
                    </Td>
                  </tr>
                ))}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function RadarView({
  data,
  assessments,
  evidence,
  objectives,
  wizardDraft,
  selectedEngineerId,
  onCreateObjective,
  onStartReview,
  onResumeDraft,
  onDiscardDraft,
  onOpenHistory,
}: {
  data: ReturnType<typeof deriveRadarData>;
  assessments: Assessment[];
  evidence: EvidenceRecord[];
  objectives: Objective[];
  wizardDraft: AssessmentWizardDraft | null;
  selectedEngineerId: string | null;
  onCreateObjective: () => void;
  onStartReview: () => void;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
  onOpenHistory: () => void;
}) {
  const completedAssessments = useMemo(
    () =>
      assessments
        .filter((assessment) => assessment.status === "Finalized")
        .sort((a, b) => new Date(b.dateCompleted).getTime() - new Date(a.dateCompleted).getTime()),
    [assessments],
  );
  const current = useMemo(
    () => +(data.reduce((s, d) => s + d.current, 0) / data.length).toFixed(2),
    [data],
  );
  const readiness = Math.round((current / 4) * 100);
  const top = [...data].sort((a, b) => b.current - a.current)[0];
  const gap = [...data].sort((a, b) => b.target - b.current - (a.target - a.current))[0];
  const [detailPane, setDetailPane] = useState<"table" | "chart">("table");
  const latest = completedAssessments[0] ?? assessments[0];
  const previousCompleted = completedAssessments[1];
  const { categories, getQuestionsForCategory } = useFramework();
  const frameworkCategoryMap = useMemo(() => {
    if (categories.length > 0) {
      return buildFrameworkCategoryMapFromContext(categories, getQuestionsForCategory);
    }
    return data.reduce<FrameworkCategoryMap>((acc, row) => {
      const matchingAssessmentCategory = latest?.categories.find(
        (category) =>
          category.categoryName === row.competency ||
          normalizeCategoryName(category.categoryName) === normalizeCategoryName(row.competency),
      );
      acc[row.competency] = {
        summary: matchingAssessmentCategory?.summary ?? "",
        items: (matchingAssessmentCategory?.questions ?? []).map(
          (question) => question.questionText,
        ),
      };
      return acc;
    }, {});
  }, [categories, data, getQuestionsForCategory, latest?.categories]);
  const categoryEntries = useMemo(
    () => Object.entries(frameworkCategoryMap),
    [frameworkCategoryMap],
  );
  const frameworkCategoryNames = useMemo(
    () => categoryEntries.map(([categoryName]) => categoryName),
    [categoryEntries],
  );
  const chartData = useMemo(() => {
    const evidenceCounts = evidence.reduce<Record<string, number>>((acc, record) => {
      const matchedCategory =
        resolveCategoryFromFramework(record.category ?? "", frameworkCategoryNames) ??
        resolveCategoryFromFramework(record.competency ?? "", frameworkCategoryNames);
      if (!matchedCategory) return acc;
      acc[matchedCategory] = (acc[matchedCategory] ?? 0) + 1;
      return acc;
    }, {});
    return data.map((r) => {
      const latestCat = latest?.categories.find(
        (c) =>
          c.categoryName === r.competency ||
          normalizeCategoryName(c.categoryName) === normalizeCategoryName(r.competency),
      );
      const previousCat = previousCompleted?.categories.find(
        (c) =>
          c.categoryName === r.competency ||
          normalizeCategoryName(c.categoryName) === normalizeCategoryName(r.competency),
      );
      const comparisonPreviousAvg =
        previousCat && previousCat.questions.length > 0
          ? previousCat.questions.reduce((sum, question) => sum + question.currentScore, 0) /
            previousCat.questions.length
          : latestCat && latestCat.questions.length > 0
            ? latestCat.questions.reduce((sum, question) => sum + question.previousScore, 0) /
              latestCat.questions.length
            : DEFAULT_EFFECTIVENESS_WEIGHT;
      const previous = +Math.min(4, (comparisonPreviousAvg / 5) * 4).toFixed(2);
      return {
        competency: r.competency,
        previous,
        current: r.current,
        target: r.target,
        evidenceCount: evidenceCounts[r.competency] ?? 0,
      };
    });
  }, [data, evidence, frameworkCategoryNames, latest, previousCompleted]);
  const dynamicBarChartHeight = Math.max(220, chartData.length * 28 + 36);
  const barAxisLabelWidth = useMemo(() => {
    const longestLabel = chartData.reduce(
      (longest, row) => (row.competency.length > longest.length ? row.competency : longest),
      "",
    );
    return Math.min(150, Math.max(110, longestLabel.length * 6.5));
  }, [chartData]);
  const formatRelativeSync = (dateValue: string | undefined): string => {
    if (!dateValue) return "No synced assessment yet";
    const parsedDate = new Date(dateValue);
    if (Number.isNaN(parsedDate.getTime())) return "Sync date unavailable";
    const elapsedMs = Date.now() - parsedDate.getTime();
    if (elapsedMs < 0) return "Just synced";
    const elapsedDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24));
    if (elapsedDays === 0) return "today";
    if (elapsedDays === 1) return "1 day ago";
    return `${elapsedDays} days ago`;
  };

  return (
    <div className="space-y-5">
      <AnimatePresence>
        {wizardDraft && (
          <motion.div
            key="ongoing-assessment-draft-banner"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <Card className="p-4" style={{ background: "#F4F5F7" }}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-2.5">
                  <Info size={16} className="mt-0.5 shrink-0" style={{ color: C.primary }} />
                  <div>
                    <div className="text-sm font-semibold" style={{ color: C.navy }}>
                      In-Progress Assessment
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: C.slate }}>
                      Draft last modified {formatDisplayDate(wizardDraft.savedAt)}.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PrimaryBtn onClick={onResumeDraft}>
                    <ClipboardList size={14} />
                    Resume Performance Review
                  </PrimaryBtn>
                  <GhostBtn onClick={onDiscardDraft}>
                    <Trash2 size={14} />
                    Discard Draft
                  </GhostBtn>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="text-sm font-semibold" style={{ color: C.navy }}>
            Promotion readiness overview
          </div>
          <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
            Current scores vs target across your competency framework.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <GhostBtn onClick={onOpenHistory}>
            <History size={14} />
            Assessment History
          </GhostBtn>
          <SecondaryBtn onClick={onStartReview}>
            <ClipboardList size={14} />
            {wizardDraft ? "Resume Performance Review" : "Start Performance Review"}
          </SecondaryBtn>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card className="p-4">
          <div
            className="text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: C.subtle }}
          >
            Overall Readiness
          </div>
          <div className="text-2xl font-bold mt-1.5 tracking-tight" style={{ color: C.navy }}>
            {readiness}%
          </div>
          <div
            className="mt-2.5 h-1.5 rounded-full overflow-hidden"
            style={{ background: "#EBECF0" }}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${readiness}%`, background: C.green }}
            />
          </div>
          <div className="text-[11px] mt-1.5" style={{ color: C.subtle }}>
            Toward target threshold
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: C.subtle }}
            >
              Top Strength
            </div>
            <Award size={16} style={{ color: C.green }} />
          </div>
          <div className="text-base font-bold mt-1.5 tracking-tight truncate" style={{ color: C.navy }}>
            {top.competency}
          </div>
          <div className="text-[11px] mt-1" style={{ color: C.subtle }}>
            {top.current.toFixed(2)} / 4
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: C.subtle }}
            >
              Primary Gap
            </div>
            <AlertTriangle size={16} style={{ color: C.red }} />
          </div>
          <div className="text-base font-bold mt-1.5 tracking-tight truncate" style={{ color: C.navy }}>
            {gap.competency}
          </div>
          <div className="text-[11px] mt-1" style={{ color: C.subtle }}>
            Gap of {(gap.target - gap.current).toFixed(2)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: C.subtle }}
            >
              Manager Status
            </div>
            <UserCheck size={16} style={{ color: C.primary }} />
          </div>
          <div className="text-base font-bold mt-1.5 tracking-tight" style={{ color: C.navy }}>
            On Track
          </div>
          <div className="text-[11px] mt-1" style={{ color: C.subtle }}>
            Last sync: {formatRelativeSync(latest?.dateCompleted)}
          </div>
        </Card>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b space-y-3" style={{ borderColor: C.border }}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="text-sm font-bold" style={{ color: C.navy }}>
                Gap Analysis
              </div>
              <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
                {detailPane === "table"
                  ? "Previous, current, delta, target, and progress. Expand a category for question-level detail."
                  : "Radar shows current vs target. Bars compare previous, current, and target by category."}
              </div>
            </div>
            <div
              className="inline-flex items-center rounded border overflow-hidden shrink-0 self-start"
              style={{ borderColor: C.border }}
              role="tablist"
              aria-label="Gap analysis view"
            >
              <button
                type="button"
                role="tab"
                aria-selected={detailPane === "table"}
                onClick={() => setDetailPane("table")}
                className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold transition-colors"
                style={{
                  background: detailPane === "table" ? C.primarySoft : "#fff",
                  color: detailPane === "table" ? C.primary : C.slate,
                }}
              >
                Table
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={detailPane === "chart"}
                onClick={() => setDetailPane("chart")}
                className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold transition-colors border-l"
                style={{
                  borderColor: C.border,
                  background: detailPane === "chart" ? C.primarySoft : "#fff",
                  color: detailPane === "chart" ? C.primary : C.slate,
                }}
              >
                Chart
              </button>
            </div>
          </div>
          {detailPane === "chart" && (
            <div className="flex items-center gap-4 text-xs" style={{ color: C.slate }}>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: C.slate }} />
                Previous
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#0052CC" }} />
                Current
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#00B8D9" }} />
                Target
              </span>
            </div>
          )}
        </div>

        {detailPane === "table" ? (
          <HierarchicalMatrix
            data={data}
            latest={latest}
            previousCompleted={previousCompleted}
            evidence={evidence}
            objectives={objectives}
            categoryMap={frameworkCategoryMap}
            selectedEngineerId={selectedEngineerId}
            onCreateObjective={onCreateObjective}
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2">
            <div className="p-5 min-w-0 xl:border-r" style={{ borderColor: C.border }}>
              <div className="flex items-center gap-2 mb-3">
                <RadarIcon size={14} style={{ color: C.primary }} />
                <div>
                  <div className="text-xs font-semibold" style={{ color: C.navy }}>
                    Radar
                  </div>
                  <div className="text-[11px]" style={{ color: C.subtle }}>
                    Current vs target
                  </div>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart
                  data={data}
                  cx="50%"
                  cy="50%"
                  outerRadius="72%"
                  margin={{ top: 20, right: 28, bottom: 20, left: 28 }}
                >
                  <PolarGrid stroke={C.border} />
                  <PolarAngleAxis dataKey="competency" tick={<CustomRadarTick />} />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 4]}
                    tick={{ fill: C.subtle, fontSize: 10 }}
                  />
                  <Radar
                    name="Target"
                    dataKey="target"
                    stroke="#00B8D9"
                    fill="#00B8D9"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                  <Radar
                    name="Current"
                    dataKey="current"
                    stroke="#0052CC"
                    fill="#0052CC"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                  <RTooltip
                    contentStyle={{
                      background: "#fff",
                      border: `1px solid ${C.border}`,
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                    formatter={(v) => `${Number(v).toFixed(2)} / 4`}
                  />
                  <Legend wrapperStyle={{ display: "none" }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div
              className="p-5 min-w-0 border-t xl:border-t-0"
              style={{ borderColor: C.border }}
            >
              <div className="flex items-center gap-2 mb-3">
                <BarChartHorizontal size={14} style={{ color: C.primary }} />
                <div>
                  <div className="text-xs font-semibold" style={{ color: C.navy }}>
                    Bars
                  </div>
                  <div className="text-[11px]" style={{ color: C.subtle }}>
                    Previous, current, target
                  </div>
                </div>
              </div>
              <div style={{ height: dynamicBarChartHeight }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                    barCategoryGap="18%"
                    barGap={2}
                  >
                    <CartesianGrid horizontal={false} stroke={C.border} />
                    <XAxis
                      type="number"
                      domain={[0, 4]}
                      tick={{ fill: C.subtle, fontSize: 10 }}
                      stroke={C.border}
                    />
                    <YAxis
                      type="category"
                      dataKey="competency"
                      width={barAxisLabelWidth}
                      dx={-4}
                      tick={{ fill: C.navy, fontSize: 10, fontWeight: 600, textAnchor: "end" }}
                      stroke={C.border}
                    />
                    <RTooltip
                      contentStyle={{
                        background: "#fff",
                        border: `1px solid ${C.border}`,
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                      formatter={(v) => `${Number(v).toFixed(2)} / 4`}
                    />
                    <Legend wrapperStyle={{ display: "none" }} />
                    <Bar
                      dataKey="previous"
                      name="Previous"
                      fill={C.slate}
                      radius={[0, 2, 2, 0]}
                      barSize={5}
                    />
                    <Bar
                      dataKey="current"
                      name="Current"
                      fill="#0052CC"
                      radius={[0, 2, 2, 0]}
                      barSize={5}
                    />
                    <Bar
                      dataKey="target"
                      name="Target"
                      fill="#00B8D9"
                      radius={[0, 2, 2, 0]}
                      barSize={5}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
