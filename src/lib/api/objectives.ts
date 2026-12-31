// src/lib/api/objectives.ts
// TanStack Query hooks for objectives domain.
// All hooks accept userId: string (from useAuth().user!.id).

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSafeErrorMessage } from "../safe-error-message";
import { supabase } from "../supabase";
import { toLocalDateString } from "../datetime";
import { objectiveRowToObjective, objectiveToRow, type Objective } from "./mappers";
import { deriveSampleRowId } from "@/features/home/shared/sample-ids";
import { notificationContent } from "./notification-copy";
import { notifyUser, resolveDirectManagerId } from "./notifications";
import { fetchAllRows } from "./fetch-all-rows";

// ── Exported interfaces ────────────────────────────────────────────────────────

export interface MoveObjectiveVariables {
  id: string;
  status: Objective["status"];
  objective: Objective;
}

// ── Query key helpers ──────────────────────────────────────────────────────────

const objectivesKey = (userId: string, archived: boolean, includeSamples: boolean) =>
  ["objectives", userId, { archived, includeSamples }] as const;

const evidenceActiveKey = (userId: string) => ["evidence", userId, { archived: false }] as const;
const objectiveEvidenceMarker = (objectiveId: string) => `[auto-objective:${objectiveId}]`;

function patchObjectiveCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string,
  update: (row: Objective) => Objective,
) {
  const caches = queryClient.getQueriesData<Objective[]>({
    queryKey: ["objectives", userId],
  });

  caches.forEach(([key, value]) => {
    if (!Array.isArray(value)) return;
    const meta = (Array.isArray(key) ? key[2] : undefined) as { archived?: boolean } | undefined;
    const archivedView = Boolean(meta?.archived);
    const next = value
      .map((row) => update(row))
      .filter((row) => (archivedView ? Boolean(row.isArchived) : !row.isArchived));
    queryClient.setQueryData(key, next);
  });
}

function objectiveLinksToLogText(links?: { label: string; url: string }[]): string {
  if (!links || links.length === 0) return "";
  return links
    .map((link) => {
      const label = link.label?.trim();
      const url = link.url?.trim();
      if (label && url) return `${label}: ${url}`;
      return url || label || "";
    })
    .filter(Boolean)
    .join(" | ");
}

const demonstrateEvidence = "Link to examples of work done that demonstrates this skill";

const buildSampleObjectives = (userId: string) =>
  buildSampleObjectiveRows(userId).map((row) => ({
    ...row,
    // Sample rows share fixed base UUIDs; scope each id to the owner so every
    // user seeds and reads their own copy instead of colliding on a global PK.
    id: deriveSampleRowId(row.id, userId),
  }));

const buildSampleObjectiveRows = (userId: string) => [
  {
    id: "00000000-0000-4000-8000-000000001011",
    user_id: userId,
    title: "Better solve customer painpoints through UX fundamentals",
    competency: "Engineering for UX",
    due: "2025-12-15",
    status: "In Progress",
    statement:
      "Enable myself to better solve the main painpoints of our customers efficiently by understanding UX Personas, the goals of good UX, how UX impacts Customers, Design Systems and UX knowledge",
    date_authored: "2025-09-24",
    success_criteria: {
      sampleSeed: true,
      targetSubcategory: "Applies UX heuristics and accessibility standards to shipped features",
      learn: [
        {
          criteria: "Use online / in-person / written resources to learn about UX Personas",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
        {
          criteria: "Use online / in-person / written resources to learn about goals of good UX",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
        {
          criteria:
            "Use online / in-person / written resources to learn about how UX impacts customers",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
        {
          criteria: "Use online / in-person / written resources to learn about Design System",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
        {
          criteria: "Use online / in-person / written resources to learn about UX knowledge",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
      ],
      demonstrate: [
        {
          criteria:
            "Demonstrate the ability to utilize components of a design system to maintain consistency in UI across a full feature",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Demonstrates the understanding of UX Personas",
          evidence: demonstrateEvidence,
        },
        {
          criteria:
            "Demonstrate the understanding of the attributes of a good UX and how they impact customers",
          evidence: demonstrateEvidence,
        },
        {
          criteria:
            "Demonstrates the capability to implement a robust error handling/feedback system",
          evidence: demonstrateEvidence,
        },
        {
          criteria:
            "Demonstrates the ability to create intuitive API endpoints that are designed around what users are trying to accomplish",
          evidence: demonstrateEvidence,
        },
      ],
      share: [
        {
          criteria:
            "Create short (5 to 10) slides to share key points from the Learn section with the team",
          evidence: "Link to Slides",
        },
        {
          criteria: "Create videos (2 to 5 mins) for each Learn criterion",
          evidence: "Link to videos",
        },
        {
          criteria: "Create documentations where possible for each Demonstrate criterion",
          evidence: "Link to documentation...",
        },
      ],
    },
    is_archived: false,
  },
  {
    id: "00000000-0000-4000-8000-000000001012",
    user_id: userId,
    title: "Increase confidence through rigorous testing strategies",
    competency: "Code Quality",
    due: "2025-01-31",
    status: "Pending Approval",
    statement:
      "Increase my satisfaction in solutions I provide for customer needs by understanding and applying test strategies and methodologies for improved solutions",
    date_authored: "2024-06-19",
    success_criteria: {
      sampleSeed: true,
      targetSubcategory: "Writes meaningful unit, integration, and system tests",
      learn: [
        {
          criteria:
            "Use online / in-person / written resources to learn about testing strategies and methodologies",
          evidence: "A documented list of high-level topics and concepts covered by the learning",
        },
      ],
      demonstrate: [
        {
          criteria: "Consistently writes meaningful, broad-scope unit tests",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Consistently writes meaningful integration tests",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Consistently writes meaningful system and functional tests",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Demonstrate understanding of white box and black box testing",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Write automation for unit, integration, system, and functional tests",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Find security flaws using penetration testing techniques",
          evidence: demonstrateEvidence,
        },
        {
          criteria: "Perform or automate performance testing",
          evidence: demonstrateEvidence,
        },
      ],
      share: [
        {
          criteria: "Create short (5 to 10) slides to share key points from the Learn section",
          evidence: "Link to Slides",
        },
        {
          criteria: "Create videos (2 to 5 mins) for each Learn criterion",
          evidence: "Link to videos",
        },
        {
          criteria: "Create documentations where possible for each Demonstrate criterion",
          evidence: "Link to documentation...",
        },
      ],
    },
    is_archived: false,
  },
  {
    id: "00000000-0000-4000-8000-000000001013",
    user_id: userId,
    title: "Deliver CI performance baseline dashboard",
    competency: "Delivery",
    due: "2025-07-10",
    status: "Completed",
    statement:
      "Published weekly CI baseline dashboard covering runtime, flaky tests, and queue delays; shared with platform leads.",
    date_authored: "2025-06-01",
    success_criteria: {
      sampleSeed: true,
      targetSubcategory: "Ships reliably with a sustainable cadence",
      learn: [],
      demonstrate: [],
      share: [],
    },
    is_archived: false,
  },
  {
    id: "00000000-0000-4000-8000-000000001014",
    user_id: userId,
    title: "Define retry/idempotency policy for payment webhooks",
    competency: "System Design",
    due: "2026-08-21",
    status: "In Progress",
    statement:
      "Publish and align on a robust idempotency and retry policy to prevent duplicate payment side effects.",
    date_authored: "2025-09-24",
    success_criteria: {
      sampleSeed: true,
      targetSubcategory: "Articulates trade-offs across consistency, availability, and cost",
      learn: [],
      demonstrate: [],
      share: [],
    },
    is_archived: false,
  },
];

const LEGACY_SAMPLE_OBJECTIVE_IDS = [
  "00000000-0000-4000-8000-000000001001",
  "00000000-0000-4000-8000-000000001002",
  "00000000-0000-4000-8000-000000001003",
  "00000000-0000-4000-8000-000000001004",
  "00000000-0000-4000-8000-000000001005",
  "00000000-0000-4000-8000-000000001006",
  "00000000-0000-4000-8000-000000001007",
  "00000000-0000-4000-8000-000000001008",
  "00000000-0000-4000-8000-000000001009",
  "00000000-0000-4000-8000-000000001010",
] as const;

const seedSampleObjectives = async (userId: string) => {
  const sampleRows = buildSampleObjectives(userId);
  const sampleIds = sampleRows.map((row) => row.id);
  const { data: existing, error: fetchError } = await supabase
    .from("objectives")
    .select("id")
    .eq("user_id", userId)
    .in("id", sampleIds);
  if (fetchError) {
    console.warn("[objectives] sample seeding skipped:", fetchError.message);
    return;
  }
  const existingIds = new Set((existing ?? []).map((row) => row.id));
  const missingRows = sampleRows.filter((row) => !existingIds.has(row.id));
  if (missingRows.length > 0) {
    const { error: insertError } = await supabase.from("objectives").insert(missingRows);
    if (insertError) {
      console.warn("[objectives] sample seeding skipped:", insertError.message);
    }
  }

  const { error: archiveLegacyError } = await supabase
    .from("objectives")
    .update({ is_archived: true, archived_date: toLocalDateString() })
    .eq("user_id", userId)
    .eq("is_archived", false)
    .in("id", [...LEGACY_SAMPLE_OBJECTIVE_IDS]);
  if (archiveLegacyError) {
    console.warn("[objectives] legacy sample archive skipped:", archiveLegacyError.message);
  }
};

// ── useObjectivesQuery ─────────────────────────────────────────────────────────

/**
 * Fetches non-archived objectives for a user, ordered by due date ascending.
 * Key: ['objectives', userId]
 * staleTime: 60s
 */
interface UseObjectivesQueryOpts {
  archived?: boolean;
  includeSamples?: boolean;
  enabled?: boolean;
}

export function useObjectivesQuery(userId: string, opts: UseObjectivesQueryOpts = {}) {
  const archived = opts.archived ?? false;
  const includeSamples = opts.includeSamples ?? true;
  const enabled = opts.enabled ?? true;
  return useQuery({
    queryKey: objectivesKey(userId, archived, includeSamples),
    queryFn: async () => {
      if (!archived && includeSamples) {
        await seedSampleObjectives(userId);
      }

      const data = await fetchAllRows((from, to) =>
        supabase
          .from("objectives")
          .select("*")
          .eq("user_id", userId)
          .eq("is_archived", archived)
          .order("sort_order", { ascending: true })
          .order("due", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      );
      const records = data.map(objectiveRowToObjective);
      if (includeSamples) return records;
      return records.filter((record) => !record.isSample);
    },
    staleTime: 60_000,
    enabled: Boolean(userId) && enabled,
  });
}

export async function fetchObjectiveById(
  userId: string,
  objectiveId: string,
): Promise<Objective | null> {
  if (!userId || !objectiveId) return null;
  const { data, error } = await supabase
    .from("objectives")
    .select("*")
    .eq("user_id", userId)
    .eq("id", objectiveId)
    .maybeSingle();
  if (error || !data) return null;
  return objectiveRowToObjective(data);
}

// ── useCreateObjective ─────────────────────────────────────────────────────────

/**
 * Inserts a new objective with status: 'Pending Approval'.
 * Invalidates ['objectives', userId] on success.
 */
export function useCreateObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (objective: Objective) => {
      const row = objectiveToRow({ ...objective, status: "Pending Approval" }, userId);
      // If no id provided, omit it so the DB generates a UUID
      const { id, ...rowWithoutId } = row;
      const insertPayload = id ? row : rowWithoutId;
      const { data, error } = await supabase
        .from("objectives")
        .insert(insertPayload)
        .select("*")
        .single();
      if (error) throw error;

      const managerId = await resolveDirectManagerId(userId);
      if (managerId) {
        await notifyUser({
          userId: managerId,
          ...notificationContent.objectiveSubmitted(objective.title),
          href: `/team/${userId}/objectives`,
        });
      }

      return objectiveRowToObjective(data);
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to create objective right now."));
    },

    onSuccess: (createdObjective) => {
      const caches = queryClient.getQueriesData<Objective[]>({
        queryKey: ["objectives", userId],
      });
      caches.forEach(([key, value]) => {
        if (!Array.isArray(value)) return;
        const meta = (Array.isArray(key) ? key[2] : undefined) as { archived?: boolean } | undefined;
        if (meta?.archived) return;
        if (value.some((row) => row.id === createdObjective.id)) return;
        queryClient.setQueryData(key, [...value, createdObjective]);
      });
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
    },
  });
}

// ── useMoveObjective ───────────────────────────────────────────────────────────

/**
 * Updates the status of an objective.
 * When status === 'Completed', also INSERTs a new evidence row with:
 *   category: 'Objective', competency: objective.competency,
 *   status: 'Pending Review', match_state: 'Unset'
 *
 * Invalidates ['objectives', userId] on success.
 * If Completed, also invalidates ['evidence', userId, { archived: false }].
 */
export function useMoveObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status, objective }: MoveObjectiveVariables) => {
      const previousStatus = objective.status;

      const { error: updateError } = await supabase
        .from("objectives")
        .update({ status })
        .eq("id", id)
        .eq("user_id", userId);
      if (updateError) throw updateError;

      if (status === "Completed" && previousStatus !== "Completed") {
        const targetSubcategory =
          objective.targetSubcategory?.trim() || objective.specific?.trim() || objective.competency;
        const sourceLinks = objectiveLinksToLogText(objective.links);
        const { error: evidenceError } = await supabase.from("evidence").insert({
          user_id: userId,
          title: objective.title,
          description: objective.statement ?? "",
          category: objective.competency,
          competency: targetSubcategory,
          source: "Objective",
          link: sourceLinks,
          status: "Reviewed",
          match_state: "Yes",
          manager_notes: objectiveEvidenceMarker(id),
          date: toLocalDateString(),
          is_archived: false,
        });
        if (evidenceError) {
          await supabase
            .from("objectives")
            .update({ status: previousStatus })
            .eq("id", id)
            .eq("user_id", userId);
          throw evidenceError;
        }
      }

      if (previousStatus === "Completed" && status === "In Progress") {
        const { error: cleanupError } = await supabase
          .from("evidence")
          .delete()
          .eq("user_id", userId)
          .eq("source", "Objective")
          .eq("manager_notes", objectiveEvidenceMarker(id));
        if (cleanupError) throw cleanupError;
      }

      if (previousStatus === "Pending Approval" && status === "In Progress") {
        await notifyUser({
          userId,
          ...notificationContent.objectiveApproved(objective.title),
          href: "/objectives",
        });
      }

      if (status === "Completed" && previousStatus !== "Completed") {
        const managerId = await resolveDirectManagerId(userId);
        if (managerId) {
          await notifyUser({
            userId: managerId,
            ...notificationContent.objectiveCompleted(objective.title),
            href: `/team/${userId}/objectives`,
          });
        }
      }
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to update objective status right now."));
    },

    onSuccess: (_data, { status, objective }) => {
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
      if (status === "Completed" || objective.status === "Completed") {
        void queryClient.invalidateQueries({
          queryKey: evidenceActiveKey(userId),
        });
      }
    },
  });
}

// ── useReorderObjectives ───────────────────────────────────────────────────────

/**
 * Persists a new card order within a single board column.
 * Accepts the ordered list of objective ids for the column and writes each row's
 * sort_order to match its index. Optimistically reorders the active cache so the
 * board reflects the change immediately.
 */
export function useReorderObjectives(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async (orderedIds: string[]) => {
      await queryClient.cancelQueries({ queryKey: ["objectives", userId] });
      const orderMap = new Map(orderedIds.map((id, index) => [id, index]));
      const caches = queryClient.getQueriesData<Objective[]>({
        queryKey: ["objectives", userId],
      });
      const snapshots: Array<[readonly unknown[], Objective[] | undefined]> = [];
      caches.forEach(([key, value]) => {
        snapshots.push([key, value]);
        if (!Array.isArray(value)) return;
        const next = value
          .map((row) => (orderMap.has(row.id) ? { ...row, sortOrder: orderMap.get(row.id)! } : row))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        queryClient.setQueryData(key, next);
      });
      return { snapshots };
    },
    mutationFn: async (orderedIds: string[]) => {
      await Promise.all(
        orderedIds.map((id, index) =>
          supabase
            .from("objectives")
            .update({ sort_order: index })
            .eq("id", id)
            .eq("user_id", userId)
            .then(({ error }) => {
              if (error) throw error;
            }),
        ),
      );
    },
    onError: (error: Error, _ids, context) => {
      context?.snapshots.forEach(([key, value]) => {
        queryClient.setQueryData(key, value);
      });
      toast.error(getSafeErrorMessage(error, "Unable to reorder objectives right now."));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["objectives", userId] });
    },
  });
}

// ── useSaveObjective ───────────────────────────────────────────────────────────

/**
 * Updates an existing objective with all fields.
 * Invalidates ['objectives', userId] on success.
 */
export function useSaveObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (objective: Objective) => {
      const row = objectiveToRow(objective, userId);
      const { data, error } = await supabase
        .from("objectives")
        .update(row)
        .eq("id", objective.id)
        .eq("user_id", userId)
        .in("status", ["Pending Approval", "In Progress"])
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Only objectives in To Do or In Progress can be edited.");
      }
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to save objective changes right now."));
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
    },
  });
}

// ── useArchiveObjective ────────────────────────────────────────────────────────

/**
 * Archives an objective: sets is_archived = true, archived_date = today.
 * Invalidates ['objectives', userId] on success.
 */
export function useArchiveObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async (id: string) => {
      patchObjectiveCaches(queryClient, userId, (row) =>
        row.id === id
          ? {
              ...row,
              isArchived: true,
              archivedDate: toLocalDateString(),
            }
          : row,
      );
    },
    mutationFn: async (id: string) => {
      const today = toLocalDateString();
      const { error } = await supabase
        .from("objectives")
        .update({ is_archived: true, archived_date: today })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to archive objective right now."));
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
    },
  });
}

// ── useRestoreObjective ────────────────────────────────────────────────────────

/**
 * Restores an archived objective: sets is_archived = false, archived_date = null.
 * Invalidates ['objectives', userId] on success.
 */
export function useRestoreObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async (id: string) => {
      patchObjectiveCaches(queryClient, userId, (row) =>
        row.id === id ? { ...row, isArchived: false, archivedDate: undefined } : row,
      );
    },
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("objectives")
        .update({ is_archived: false, archived_date: null })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to restore objective right now."));
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
    },
  });
}

// ── useDeleteObjective ─────────────────────────────────────────────────────────

/**
 * Permanently deletes an objective.
 * Invalidates ['objectives', userId] on success.
 */
export function useDeleteObjective(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (objectiveOrId: Objective | string) => {
      const id = typeof objectiveOrId === "string" ? objectiveOrId : objectiveOrId.id;
      const { error } = await supabase
        .from("objectives")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;

      const { error: cleanupError } = await supabase
        .from("evidence")
        .delete()
        .eq("user_id", userId)
        .eq("source", "Objective")
        .eq("manager_notes", objectiveEvidenceMarker(id));
      if (cleanupError) throw cleanupError;
    },

    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to delete objective right now."));
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["objectives", userId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["evidence", userId],
      });
    },
  });
}
