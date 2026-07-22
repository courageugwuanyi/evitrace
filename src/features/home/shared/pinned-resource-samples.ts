import { SAMPLE_KNOWLEDGE_IDS } from "@/features/home/knowledge/knowledge-samples";
import { buildKnowledgePinUrl, buildReportPinUrl } from "@/features/home/shared/pinned-resource-targets";
import { deriveSampleRowId } from "@/features/home/shared/sample-ids";

/** Base UUID of the first sample objective (see buildSampleObjectives). */
const SAMPLE_OBJECTIVE_BASE_ID = "00000000-0000-4000-8000-000000001011";

export type PinnedResourceRow = {
  id: string;
  title: string;
  url: string | null;
  resource_type: "evidence" | "objective" | "generic";
  evidence_id: string | null;
  objective_id: string | null;
  workspace_id: string;
  pinned_by: string;
  created_at: string;
  isSample?: boolean;
};

export function buildSamplePinnedResources(workspaceId: string): PinnedResourceRow[] {
  const now = new Date().toISOString();
  return [
    {
      id: `sample-pin-report-${workspaceId}`,
      workspace_id: workspaceId,
      title: "Sample Review Report: Q2 2026",
      url: buildReportPinUrl("REV-2026-Q2"),
      resource_type: "generic",
      evidence_id: null,
      objective_id: null,
      pinned_by: workspaceId,
      created_at: now,
      isSample: true,
    },
    {
      id: `sample-pin-knowledge-${workspaceId}`,
      workspace_id: workspaceId,
      title: "Sample Knowledge: Debugging N+1 queries",
      url: buildKnowledgePinUrl(deriveSampleRowId(SAMPLE_KNOWLEDGE_IDS[0], workspaceId)),
      resource_type: "generic",
      evidence_id: null,
      objective_id: null,
      pinned_by: workspaceId,
      created_at: now,
      isSample: true,
    },
    {
      id: `sample-pin-objective-${workspaceId}`,
      workspace_id: workspaceId,
      title: "Sample Objective: UX capability growth",
      url: "https://example.com/okr-ux",
      resource_type: "objective",
      evidence_id: null,
      objective_id: deriveSampleRowId(SAMPLE_OBJECTIVE_BASE_ID, workspaceId),
      pinned_by: workspaceId,
      created_at: now,
      isSample: true,
    },
  ];
}
