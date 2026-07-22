import { supabase } from "@/lib/supabase";
import type { KnowledgeReferenceLink } from "@/features/home/knowledge/knowledge";
import { deriveSampleRowId } from "@/features/home/shared/sample-ids";

/** Fixed base UUIDs for sample knowledge; scoped per user before seeding. */
export const SAMPLE_KNOWLEDGE_IDS = [
  "00000000-0000-4000-8000-000000003001",
  "00000000-0000-4000-8000-000000003002",
] as const;

/** Per-user sample knowledge ids (what actually lands in the database). */
export const sampleKnowledgeIdsForOwner = (ownerId: string): string[] =>
  SAMPLE_KNOWLEDGE_IDS.map((baseId) => deriveSampleRowId(baseId, ownerId));

/**
 * A knowledge item is a sample when its id matches this owner's derived sample
 * ids. Legacy base ids are also matched so historical rows keep their sample
 * flag. `ownerId` is optional for call sites that only have the row id.
 */
export const isSampleKnowledgeId = (id: string, ownerId?: string | null): boolean => {
  if ((SAMPLE_KNOWLEDGE_IDS as readonly string[]).includes(id)) return true;
  if (!ownerId) return false;
  return sampleKnowledgeIdsForOwner(ownerId).includes(id);
};

type SampleKnowledgeInsert = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  reference_links: KnowledgeReferenceLink[];
};

const buildSampleKnowledgeRows = (userId: string): SampleKnowledgeInsert[] => [
  {
    id: deriveSampleRowId(SAMPLE_KNOWLEDGE_IDS[0], userId),
    user_id: userId,
    title: "Debugging N+1 queries with query plans",
    description:
      "When order timeline endpoints slow down under load, inspect the ORM query count first. Collapsing related fetches into a single join or batched lookup removed the N+1 bottleneck and cut p95 latency.",
    reference_links: [
      { url: "https://www.youtube.com/watch?v=HXV3zeQKqGY", displayMode: "embed" },
      {
        url: "https://docs.google.com/document/d/1h_0CBwlhcvUVPZUnPFht4NmXJSwe3l1PsW5H4xzh3xg/edit",
        displayMode: "embed",
      },
    ],
  },
  {
    id: deriveSampleRowId(SAMPLE_KNOWLEDGE_IDS[1], userId),
    user_id: userId,
    title: "Incident communication checklist",
    description:
      "Keep incident updates short and timed. Lead with impact, current mitigation, and next checkpoint. Link the status doc so stakeholders can self-serve between updates.",
    reference_links: [
      { url: "https://www.atlassian.com/incident-management", displayMode: "link" },
    ],
  },
];

export const seedSampleKnowledgeItems = async (userId: string) => {
  const sampleRows = buildSampleKnowledgeRows(userId);
  const sampleIds = sampleRows.map((row) => row.id);

  const { data: existing, error: existingError } = await (supabase as any)
    .from("knowledge_items")
    .select("id")
    .eq("user_id", userId)
    .in("id", sampleIds);

  if (existingError) {
    console.warn("[knowledge] sample lookup skipped:", existingError.message);
    return;
  }

  const existingIds = new Set(
    ((existing ?? []) as Array<{ id: string }>).map((row) => row.id),
  );
  const missingRows = sampleRows.filter((row) => !existingIds.has(row.id));
  if (missingRows.length === 0) return;

  const { error: insertError } = await (supabase as any)
    .from("knowledge_items")
    .insert(missingRows);
  if (insertError) {
    console.warn("[knowledge] sample seeding skipped:", insertError.message);
  }
};
