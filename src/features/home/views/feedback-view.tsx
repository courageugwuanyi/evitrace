import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  Clock3,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  Plus,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import {
  getEngineerFeedbackDossier,
  getIncomingFeedbackRequests,
  getOutgoingFeedbackRequests,
  listFeedbackTeammates,
  requestPeerFeedback,
  submitPeerFeedback,
  type FeedbackTeammate,
} from "@/lib/api/feedback";
import { notificationContent } from "@/lib/api/notification-copy";
import { notifyUser } from "@/lib/api/notifications";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import type { ThreeSixtyFeedback } from "@/lib/database.types";
import { Badge, Card, Field, PrimaryBtn, C, Select } from "@/features/home/shared/ui-kit";
import { Lightbulb, PaperPlaneTilt } from "@phosphor-icons/react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { ListPager } from "@/components/ui/list-pager";
import { usePagination } from "@/hooks/use-pagination";

type FeedbackViewMode = "my_insights" | "requests";
type RelationshipType = ThreeSixtyFeedback["relationship_type"];
type ExecutionVector = NonNullable<ThreeSixtyFeedback["execution_vector"]>;

type TeamMember = FeedbackTeammate;

type FormStateByRequest = Record<
  string,
  {
    continueText: string;
    stopText: string;
    startText: string;
    vector: ExecutionVector;
  }
>;

const RELATION_OPTIONS: Array<{ value: RelationshipType; label: string }> = [
  { value: "peer_engineer", label: "Peer Engineer" },
  { value: "ux_partner", label: "UX Partner" },
  { value: "product_manager", label: "Product Manager" },
  { value: "pmm_partner", label: "PMM" },
  { value: "quality_engineer", label: "Quality Engineer" },
];

const EXECUTION_VECTOR_OPTIONS: Array<{
  value: ExecutionVector;
  label: string;
  shortLabel: string;
}> = [
  {
    value: "working_below",
    label: "Working below current level baseline",
    shortLabel: "Below baseline",
  },
  {
    value: "meeting_expectations",
    label: "Fully meeting level expectations",
    shortLabel: "Meeting expectations",
  },
  {
    value: "executing_above",
    label: "Actively executing at the next level up",
    shortLabel: "Above level",
  },
];

const ANONYMITY_THRESHOLD = 3;

export const summarizeExecutionVectors = (
  rows: Array<{ execution_vector: ExecutionVector | null }>,
): Array<{ value: ExecutionVector; label: string; shortLabel: string; count: number }> => {
  const counts: Record<ExecutionVector, number> = {
    working_below: 0,
    meeting_expectations: 0,
    executing_above: 0,
  };
  for (const row of rows) {
    const vector = row.execution_vector;
    if (vector && Object.prototype.hasOwnProperty.call(counts, vector)) {
      counts[vector] += 1;
    }
  }
  return EXECUTION_VECTOR_OPTIONS.map((option) => ({
    ...option,
    count: counts[option.value],
  }));
};

const EmptySlate = ({ message }: { message: string }) => (
  <div
    className="rounded-md border border-dashed px-5 py-10 text-center text-sm"
    style={{ borderColor: C.border, color: C.subtle }}
  >
    {message}
  </div>
);

const initialsFor = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
};

function MenuSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string; description?: string }>;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} className="relative w-full min-w-0 max-w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full min-w-0 max-w-full items-center gap-2 min-h-10 rounded-lg border bg-[var(--ev-muted)] hover:bg-card px-3 py-2 pr-8 text-left transition-colors"
        style={{ borderColor: C.border, color: C.navy }}
      >
        {selected ? (
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-snug wrap-break-word">
              {selected.label}
            </span>
          </span>
        ) : (
          <span className="text-sm truncate" style={{ color: C.subtle }}>
            {placeholder}
          </span>
        )}
        <ChevronDown
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none shrink-0"
          style={{ color: C.subtle }}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-md border bg-card shadow-lg"
          style={{ borderColor: C.border }}
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className="flex w-full min-w-0 items-start px-3 py-2.5 text-left transition-colors hover:bg-[var(--ev-muted)]"
                style={{
                  background: active ? C.primarySoft : undefined,
                  color: C.navy,
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug wrap-break-word">
                    {option.label}
                  </span>
                  {option.description ? (
                    <span
                      className="block text-[11px] mt-0.5 leading-snug"
                      style={{ color: C.subtle }}
                    >
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function TeammateSelect({
  teammates,
  value,
  pendingReviewerIds,
  priorReviewerIds,
  onChange,
}: {
  teammates: TeamMember[];
  value: string;
  pendingReviewerIds: Set<string>;
  priorReviewerIds: Map<string, unknown>;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = teammates.find((member) => member.id === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} className="relative w-full min-w-0 max-w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full min-w-0 max-w-full items-center gap-2 h-10 rounded-lg border bg-[var(--ev-muted)] hover:bg-card px-3 pr-8 text-left transition-colors"
        style={{ borderColor: C.border, color: C.navy }}
      >
        {selected ? (
          <>
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
              style={{ background: C.primarySoft, color: C.primary }}
            >
              {initialsFor(selected.fullName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold truncate">{selected.fullName}</span>
              {selected.jobTitle ? (
                <span className="block text-[11px] truncate" style={{ color: C.subtle }}>
                  {selected.jobTitle}
                </span>
              ) : null}
            </span>
          </>
        ) : (
          <span className="text-sm truncate" style={{ color: C.subtle }}>
            Select a teammate
          </span>
        )}
        <ChevronDown
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none shrink-0"
          style={{ color: C.subtle }}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-md border bg-card shadow-lg"
          style={{ borderColor: C.border }}
        >
          {teammates.map((member) => {
            const pending = pendingReviewerIds.has(member.id);
            const prior = priorReviewerIds.has(member.id);
            const active = member.id === value;
            return (
              <button
                key={member.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(member.id);
                  setOpen(false);
                }}
                className="flex w-full min-w-0 items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--ev-muted)]"
                style={{
                  background: active ? C.primarySoft : undefined,
                  color: C.navy,
                }}
              >
                <span
                  className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{ background: active ? C.card : C.primarySoft, color: C.primary }}
                >
                  {initialsFor(member.fullName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold truncate">{member.fullName}</span>
                  <span className="block text-[11px] truncate" style={{ color: C.subtle }}>
                    {member.jobTitle?.trim() || "Teammate"}
                    {pending ? " · pending" : prior ? " · requested before" : ""}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

const shuffleStrings = (values: string[]): string[] => {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const formatDateLabel = (isoDate: string): string =>
  new Date(isoDate).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const addMonths = (base: Date, months: number): Date => {
  const next = new Date(base);
  next.setMonth(next.getMonth() + months);
  return next;
};

const textareaClassName =
  "w-full rounded-md border bg-[var(--ev-muted)] px-3 py-2 text-sm leading-relaxed outline-none transition-all focus:bg-card";

export function FeedbackView() {
  const { userId } = useAuth();
  const activeUserId = userId ?? "";
  const [activeView, setActiveView] = useState<FeedbackViewMode>("my_insights");
  const [selectedReviewerId, setSelectedReviewerId] = useState("");
  const [selectedRelationType, setSelectedRelationType] =
    useState<RelationshipType>("peer_engineer");
  const [expandedIncomingId, setExpandedIncomingId] = useState<string | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<ThreeSixtyFeedback[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<ThreeSixtyFeedback[]>([]);
  const [dossierRows, setDossierRows] = useState<ThreeSixtyFeedback[]>([]);
  const [requestCadenceMonths, setRequestCadenceMonths] = useState<1 | 2 | 3 | 6>(3);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [isSubmittingEvaluation, setIsSubmittingEvaluation] = useState(false);
  const [formState, setFormState] = useState<FormStateByRequest>({});

  const { data: teammates = [] } = useQuery({
    queryKey: ["three-sixty-team-members", activeUserId],
    enabled: Boolean(activeUserId),
    queryFn: (): Promise<TeamMember[]> => listFeedbackTeammates(),
  });

  const loadFeedbackData = useCallback(async () => {
    if (!activeUserId) {
      setIncomingRequests([]);
      setOutgoingRequests([]);
      setDossierRows([]);
      setIsBootstrapping(false);
      return;
    }
    setIsBootstrapping(true);
    try {
      const [incoming, dossier, outgoing] = await Promise.all([
        getIncomingFeedbackRequests(),
        getEngineerFeedbackDossier(activeUserId),
        getOutgoingFeedbackRequests(activeUserId),
      ]);
      setIncomingRequests(incoming);
      setDossierRows(dossier);
      setOutgoingRequests(outgoing);
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to load feedback data."));
    } finally {
      setIsBootstrapping(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    void loadFeedbackData();
  }, [loadFeedbackData]);

  const submittedCount = dossierRows.length;
  const thresholdMet = submittedCount >= ANONYMITY_THRESHOLD;
  const pendingCount = incomingRequests.length;
  const pendingReviewerIds = useMemo(
    () =>
      new Set(
        outgoingRequests.filter((row) => row.status === "pending").map((row) => row.reviewer_id),
      ),
    [outgoingRequests],
  );
  const latestByReviewer = useMemo(() => {
    const byReviewer = new Map<string, ThreeSixtyFeedback>();
    for (const row of outgoingRequests) {
      const existing = byReviewer.get(row.reviewer_id);
      if (!existing) {
        byReviewer.set(row.reviewer_id, row);
        continue;
      }
      if (new Date(row.created_at).getTime() > new Date(existing.created_at).getTime()) {
        byReviewer.set(row.reviewer_id, row);
      }
    }
    return byReviewer;
  }, [outgoingRequests]);
  const selectedReviewerLatestRequest = selectedReviewerId
    ? latestByReviewer.get(selectedReviewerId)
    : undefined;
  const nextEligibleDate = selectedReviewerLatestRequest
    ? addMonths(new Date(selectedReviewerLatestRequest.created_at), requestCadenceMonths)
    : null;
  const canRequestSelectedReviewer = !nextEligibleDate || Date.now() >= nextEligibleDate.getTime();
  const selectedHasPendingRequest =
    Boolean(selectedReviewerId) && pendingReviewerIds.has(selectedReviewerId);

  const shuffledContinue = useMemo(
    () =>
      shuffleStrings(
        dossierRows
          .map((row) => row.continue_feedback?.trim() ?? "")
          .filter((value) => value.length > 0),
      ),
    [dossierRows],
  );
  const shuffledStop = useMemo(
    () =>
      shuffleStrings(
        dossierRows
          .map((row) => row.stop_feedback?.trim() ?? "")
          .filter((value) => value.length > 0),
      ),
    [dossierRows],
  );
  const shuffledStart = useMemo(
    () =>
      shuffleStrings(
        dossierRows
          .map((row) => row.start_feedback?.trim() ?? "")
          .filter((value) => value.length > 0),
      ),
    [dossierRows],
  );
  const executionSummary = useMemo(() => summarizeExecutionVectors(dossierRows), [dossierRows]);
  const executionVotes = useMemo(
    () => executionSummary.reduce((sum, item) => sum + item.count, 0),
    [executionSummary],
  );

  async function handleRequestPeerFeedback() {
    if (!activeUserId) {
      toast.error("Please sign in to request feedback.");
      return;
    }
    if (!selectedReviewerId) {
      toast.error("Select a teammate first.");
      return;
    }
    if (selectedHasPendingRequest) {
      toast.error("This teammate already has a pending request from you.");
      return;
    }
    if (!canRequestSelectedReviewer && nextEligibleDate) {
      toast.error(
        `Request already sent recently. You can send the next request on ${formatDateLabel(nextEligibleDate.toISOString())}.`,
      );
      return;
    }
    setIsSubmittingRequest(true);
    try {
      await requestPeerFeedback(activeUserId, selectedReviewerId, selectedRelationType);
      await notifyUser({
        userId: selectedReviewerId,
        ...notificationContent.peerFeedbackRequested(),
        href: "/feedback",
      });
      setSelectedReviewerId("");
      setSelectedRelationType("peer_engineer");
      toast.success("Feedback request sent");
      await loadFeedbackData();
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Unable to send request."));
    } finally {
      setIsSubmittingRequest(false);
    }
  }

  async function handleSubmitEvaluation(request: ThreeSixtyFeedback) {
    const currentForm = formState[request.id];
    if (!currentForm) {
      toast.error("Complete all required fields first.");
      return;
    }
    if (
      currentForm.continueText.trim().length === 0 ||
      currentForm.stopText.trim().length === 0 ||
      currentForm.startText.trim().length === 0
    ) {
      toast.error("All three text sections are required.");
      return;
    }
    setIsSubmittingEvaluation(true);
    try {
      await submitPeerFeedback(request.id, {
        continueText: currentForm.continueText.trim(),
        stopText: currentForm.stopText.trim(),
        startText: currentForm.startText.trim(),
        vector: currentForm.vector,
      });
      await notifyUser({
        userId: request.engineer_id,
        ...notificationContent.peerFeedbackSubmitted(),
        href: "/feedback",
      });
      toast.success("Evaluation submitted");
      setIncomingRequests((previous) => previous.filter((item) => item.id !== request.id));
      setExpandedIncomingId(null);
      setFormState((previous) => {
        const next = { ...previous };
        delete next[request.id];
        return next;
      });
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Unable to submit evaluation."));
    } finally {
      setIsSubmittingEvaluation(false);
    }
  }

  const outgoingPagination = usePagination(outgoingRequests, { initialPageSize: 10 });
  const incomingPagination = usePagination(incomingRequests, { initialPageSize: 10 });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="text-sm font-semibold" style={{ color: C.navy }}>
            360 Feedback
          </div>
          <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
            Request peer input. Insights unlock after {ANONYMITY_THRESHOLD} submissions for
            anonymity.
          </div>
        </div>
        <SegmentedTabs
          label="Feedback view"
          value={activeView}
          onChange={setActiveView}
          items={[
            { id: "my_insights", label: "My Insights", icon: <Lightbulb size={15} /> },
            {
              id: "requests",
              label: "Requests",
              icon: <PaperPlaneTilt size={15} />,
              count: pendingCount > 0 ? pendingCount : undefined,
            },
          ]}
        />
      </div>

      {activeView === "my_insights" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-5 items-start">
          <Card className="p-6 space-y-5 min-w-0 overflow-visible">
            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
                Request feedback
              </h3>
              <p className="text-xs mt-1" style={{ color: C.subtle }}>
                Send a request to someone on your manager-linked team.
              </p>
            </div>

            {teammates.length === 0 ? (
              <EmptySlate message="No teammates yet. Connect to a manager, or have peers connect to the same manager, to request feedback." />
            ) : (
              <div className="space-y-4 min-w-0">
                <Field label="Teammate">
                  <TeammateSelect
                    teammates={teammates}
                    value={selectedReviewerId}
                    pendingReviewerIds={pendingReviewerIds}
                    priorReviewerIds={latestByReviewer}
                    onChange={setSelectedReviewerId}
                  />
                </Field>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold" style={{ color: C.subtle }}>
                    Working relationship
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {RELATION_OPTIONS.map((option) => {
                      const active = selectedRelationType === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setSelectedRelationType(option.value)}
                          className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                          style={{
                            borderColor: active ? C.primary : C.border,
                            background: active ? C.primarySoft : C.card,
                            color: active ? C.primary : C.slate,
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(selectedHasPendingRequest ||
                  (selectedReviewerLatestRequest && !canRequestSelectedReviewer)) && (
                  <div
                    className="rounded-md border px-3 py-2 text-xs leading-relaxed"
                    style={{
                      borderColor: "var(--ev-amber-line)",
                      background: C.amberSoft,
                      color: "var(--ev-amber-ink)",
                    }}
                  >
                    {selectedHasPendingRequest
                      ? "This teammate already has an open request from you."
                      : nextEligibleDate
                        ? `You can ask this teammate again after ${formatDateLabel(nextEligibleDate.toISOString())}.`
                        : null}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                  <Field label="Re-request cooldown">
                    <Select
                      value={String(requestCadenceMonths)}
                      onChange={(event) =>
                        setRequestCadenceMonths(Number(event.target.value) as 1 | 2 | 3 | 6)
                      }
                    >
                      <option value="1">1 month</option>
                      <option value="2">2 months</option>
                      <option value="3">3 months</option>
                      <option value="6">6 months</option>
                    </Select>
                  </Field>
                  <PrimaryBtn
                    type="button"
                    onClick={handleRequestPeerFeedback}
                    disabled={
                      isSubmittingRequest ||
                      !selectedReviewerId ||
                      !canRequestSelectedReviewer ||
                      selectedHasPendingRequest
                    }
                    className="justify-center disabled:opacity-60 sm:min-w-[140px]"
                  >
                    {isSubmittingRequest ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Send size={14} />
                    )}
                    Send request
                  </PrimaryBtn>
                </div>
              </div>
            )}

            <div className="pt-4 border-t space-y-3" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold" style={{ color: C.navy }}>
                  Sent requests
                </div>
                <div className="text-[11px]" style={{ color: C.subtle }}>
                  {outgoingRequests.length}
                </div>
              </div>
              {outgoingRequests.length === 0 ? (
                <p className="text-xs" style={{ color: C.subtle }}>
                  No requests sent yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {outgoingPagination.pageItems.map((row) => {
                    const pending = row.status === "pending";
                    return (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                        style={{ borderColor: C.border }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate" style={{ color: C.navy }}>
                            {row.profiles?.full_name ?? "Teammate"}
                          </div>
                          <div className="text-[11px]" style={{ color: C.subtle }}>
                            {formatDateLabel(row.created_at)}
                          </div>
                        </div>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0"
                          style={{ color: pending ? "var(--ev-amber-ink)" : "var(--ev-green-ink)" }}
                        >
                          {pending ? <Clock3 size={12} /> : <CheckCircle2 size={12} />}
                          {pending ? "Awaiting" : "Done"}
                        </span>
                      </div>
                    );
                  })}
                  <ListPager
                    page={outgoingPagination.page}
                    totalPages={outgoingPagination.totalPages}
                    totalItems={outgoingPagination.totalItems}
                    pageSize={outgoingPagination.pageSize}
                    startIndex={outgoingPagination.startIndex}
                    endIndex={outgoingPagination.endIndex}
                    onPageChange={outgoingPagination.setPage}
                    className="px-0 pt-2 pb-0"
                  />
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-4 min-w-0">
            <div>
              <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
                Insights
              </h3>
              <p className="text-xs mt-1" style={{ color: C.subtle }}>
                Anonymous execution signals and Continue / Change / Start themes from submitted
                reviews.
              </p>
            </div>

            {isBootstrapping ? (
              <div className="py-12 text-center text-sm" style={{ color: C.subtle }}>
                Loading feedback...
              </div>
            ) : !thresholdMet ? (
              <div className="py-10 px-4 text-center space-y-3">
                <div
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border"
                  style={{ background: C.amberSoft, borderColor: "var(--ev-amber-line)" }}
                >
                  <Lock size={16} style={{ color: "var(--ev-amber-ink)" }} />
                </div>
                <div className="text-sm font-semibold" style={{ color: C.navy }}>
                  Insights locked
                </div>
                <p className="text-xs leading-relaxed max-w-sm mx-auto" style={{ color: C.subtle }}>
                  {submittedCount} of {ANONYMITY_THRESHOLD} submissions received. Themes stay hidden
                  until the minimum is met so no single voice can be identified.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="text-[11px] font-medium" style={{ color: C.subtle }}>
                  Based on {submittedCount} anonymous submissions
                </div>

                <div className="space-y-3 rounded-md border p-4" style={{ borderColor: C.border }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold " style={{ color: C.subtle }}>
                      Overall execution level
                    </div>
                    <Badge tone="neutral">{executionVotes} votes</Badge>
                  </div>
                  {executionVotes === 0 ? (
                    <p className="text-sm" style={{ color: C.subtle }}>
                      No execution ratings were included in submitted reviews yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {executionSummary.map((item) => {
                        const pct =
                          executionVotes > 0 ? Math.round((item.count / executionVotes) * 100) : 0;
                        return (
                          <div key={item.value} className="space-y-1.5 min-w-0">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold truncate" style={{ color: C.navy }}>
                                {item.shortLabel}
                              </span>
                              <span className="shrink-0" style={{ color: C.subtle }}>
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div
                              className="h-1.5 w-full rounded-full overflow-hidden"
                              style={{ background: "var(--ev-muted)" }}
                            >
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  background:
                                    item.value === "executing_above"
                                      ? C.green
                                      : item.value === "working_below"
                                        ? C.amber
                                        : C.primary,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {(
                    [
                      {
                        key: "continue",
                        title: "Continue",
                        subtitle: "Strengths to keep reinforcing",
                        items: shuffledContinue,
                        icon: <CheckCircle2 size={14} />,
                        tone: {
                          bg: C.greenSoft,
                          fg: "var(--ev-green-ink)",
                          accent: C.green,
                          badge: "success" as const,
                        },
                      },
                      {
                        key: "change",
                        title: "Change",
                        subtitle: "Adjustments that would help most",
                        items: shuffledStop,
                        icon: <RefreshCw size={14} />,
                        tone: {
                          bg: C.amberSoft,
                          fg: "var(--ev-amber-ink)",
                          accent: C.amber,
                          badge: "warning" as const,
                        },
                      },
                      {
                        key: "start",
                        title: "Start",
                        subtitle: "New focus areas to grow into",
                        items: shuffledStart,
                        icon: <Plus size={14} />,
                        tone: {
                          bg: C.primarySoft,
                          fg: C.primary,
                          accent: C.primary,
                          badge: "info" as const,
                        },
                      },
                    ] as const
                  ).map((section) => (
                    <div
                      key={section.key}
                      className="rounded-md border overflow-hidden"
                      style={{ borderColor: C.border }}
                    >
                      <div
                        className="flex items-start justify-between gap-3 px-4 py-3 border-b"
                        style={{
                          borderColor: C.border,
                          background: section.tone.bg,
                        }}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
                            style={{ background: C.card, color: section.tone.fg }}
                          >
                            {section.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold" style={{ color: C.navy }}>
                              {section.title}
                            </div>
                            <div className="text-[11px] mt-0.5" style={{ color: C.subtle }}>
                              {section.subtitle}
                            </div>
                          </div>
                        </div>
                        <Badge tone={section.tone.badge}>{section.items.length}</Badge>
                      </div>
                      <div className="px-4 py-3 bg-card">
                        {section.items.length === 0 ? (
                          <p className="text-sm py-2" style={{ color: C.subtle }}>
                            No themes in this area yet.
                          </p>
                        ) : (
                          <ul className="space-y-2.5">
                            {section.items.map((item, idx) => (
                              <li
                                key={`${section.key}-${idx}`}
                                className="flex gap-3 text-sm leading-relaxed"
                                style={{ color: C.slate }}
                              >
                                <span
                                  className="mt-2 h-1.5 w-1.5 rounded-full shrink-0"
                                  style={{ background: section.tone.accent }}
                                  aria-hidden
                                />
                                <span className="min-w-0">{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <Card className="p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
              Requests for you
            </h3>
            <p className="text-xs mt-1" style={{ color: C.subtle }}>
              Respond to teammates who asked for your feedback.
            </p>
          </div>

          {isBootstrapping ? (
            <div className="py-12 text-center text-sm" style={{ color: C.subtle }}>
              Loading requests...
            </div>
          ) : incomingRequests.length === 0 ? (
            <EmptySlate message="Nothing waiting for you. New requests will show up here." />
          ) : (
            <div className="space-y-3">
              {incomingPagination.pageItems.map((request) => {
                const expanded = expandedIncomingId === request.id;
                const currentForm = formState[request.id] ?? {
                  continueText: "",
                  stopText: "",
                  startText: "",
                  vector: "meeting_expectations" as ExecutionVector,
                };
                const canSubmit =
                  currentForm.continueText.trim().length > 0 &&
                  currentForm.stopText.trim().length > 0 &&
                  currentForm.startText.trim().length > 0;
                const requesterName = request.profiles?.full_name || "Teammate";

                return (
                  <div
                    key={request.id}
                    className="rounded-md border"
                    style={{ borderColor: C.border }}
                  >
                    <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold shrink-0"
                          style={{ background: C.primarySoft, color: C.primary }}
                        >
                          {initialsFor(requesterName)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate" style={{ color: C.navy }}>
                            {requesterName}
                          </div>
                          <div className="text-[11px]" style={{ color: C.subtle }}>
                            Asked for your feedback
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIncomingId((previous) =>
                            previous === request.id ? null : request.id,
                          )
                        }
                        className="inline-flex h-8 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors shrink-0"
                        style={{
                          borderColor: C.border,
                          background: expanded ? C.primarySoft : C.card,
                          color: expanded ? C.primary : C.slate,
                        }}
                      >
                        {expanded ? "Hide" : "Respond"}
                        <ChevronDown
                          size={14}
                          className={`ml-1.5 transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden border-t"
                          style={{ borderColor: C.border }}
                        >
                          <div className="space-y-4 px-4 py-4 min-w-0">
                            <label className="space-y-1.5 block">
                              <span className="text-xs font-semibold" style={{ color: C.slate }}>
                                Continue - what should they keep doing?
                              </span>
                              <textarea
                                value={currentForm.continueText}
                                onChange={(event) =>
                                  setFormState((previous) => ({
                                    ...previous,
                                    [request.id]: {
                                      ...currentForm,
                                      continueText: event.target.value,
                                    },
                                  }))
                                }
                                rows={3}
                                className={textareaClassName}
                                style={{ borderColor: C.border, color: C.navy }}
                              />
                            </label>
                            <label className="space-y-1.5 block">
                              <span className="text-xs font-semibold" style={{ color: C.slate }}>
                                Change - what should they adjust?
                              </span>
                              <textarea
                                value={currentForm.stopText}
                                onChange={(event) =>
                                  setFormState((previous) => ({
                                    ...previous,
                                    [request.id]: {
                                      ...currentForm,
                                      stopText: event.target.value,
                                    },
                                  }))
                                }
                                rows={3}
                                className={textareaClassName}
                                style={{ borderColor: C.border, color: C.navy }}
                              />
                            </label>
                            <label className="space-y-1.5 block">
                              <span className="text-xs font-semibold" style={{ color: C.slate }}>
                                Start - what should they focus on next?
                              </span>
                              <textarea
                                value={currentForm.startText}
                                onChange={(event) =>
                                  setFormState((previous) => ({
                                    ...previous,
                                    [request.id]: {
                                      ...currentForm,
                                      startText: event.target.value,
                                    },
                                  }))
                                }
                                rows={3}
                                className={textareaClassName}
                                style={{ borderColor: C.border, color: C.navy }}
                              />
                            </label>
                            <Field label="Overall execution level">
                              <MenuSelect
                                value={currentForm.vector}
                                placeholder="Select execution level"
                                options={EXECUTION_VECTOR_OPTIONS.map((option) => ({
                                  value: option.value,
                                  label: option.label,
                                }))}
                                onChange={(nextValue) =>
                                  setFormState((previous) => ({
                                    ...previous,
                                    [request.id]: {
                                      ...currentForm,
                                      vector: nextValue as ExecutionVector,
                                    },
                                  }))
                                }
                              />
                            </Field>
                            <div className="flex justify-end">
                              <PrimaryBtn
                                type="button"
                                onClick={() => void handleSubmitEvaluation(request)}
                                disabled={!canSubmit || isSubmittingEvaluation}
                                className="disabled:opacity-60"
                              >
                                {isSubmittingEvaluation ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : null}
                                Submit feedback
                              </PrimaryBtn>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              <ListPager
                page={incomingPagination.page}
                totalPages={incomingPagination.totalPages}
                totalItems={incomingPagination.totalItems}
                pageSize={incomingPagination.pageSize}
                startIndex={incomingPagination.startIndex}
                endIndex={incomingPagination.endIndex}
                onPageChange={incomingPagination.setPage}
                className="px-0 pt-3 pb-0"
              />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
