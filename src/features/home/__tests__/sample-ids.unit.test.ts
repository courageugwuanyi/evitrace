import { describe, expect, it } from "vitest";
import { deriveSampleRowId } from "@/features/home/shared/sample-ids";
import {
  isSampleKnowledgeId,
  sampleKnowledgeIdsForOwner,
  SAMPLE_KNOWLEDGE_IDS,
} from "@/features/home/knowledge/knowledge-samples";

const BASE = "00000000-0000-4000-8000-000000002001";
const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("deriveSampleRowId", () => {
  it("produces a valid, stable, per-user UUID", () => {
    const first = deriveSampleRowId(BASE, USER_A);
    expect(first).toMatch(UUID_RE);
    expect(deriveSampleRowId(BASE, USER_A)).toBe(first);
  });

  it("gives different owners different ids (no cross-user PK collision)", () => {
    expect(deriveSampleRowId(BASE, USER_A)).not.toBe(deriveSampleRowId(BASE, USER_B));
  });

  it("gives different base rows different ids for the same owner", () => {
    const other = "00000000-0000-4000-8000-000000002002";
    expect(deriveSampleRowId(BASE, USER_A)).not.toBe(deriveSampleRowId(other, USER_A));
  });

  it("falls back to the base id when the owner is not a uuid", () => {
    expect(deriveSampleRowId(BASE, "not-a-uuid")).toBe(BASE);
  });
});

describe("isSampleKnowledgeId", () => {
  it("matches this owner's derived sample ids", () => {
    const derived = sampleKnowledgeIdsForOwner(USER_A);
    expect(derived).toHaveLength(SAMPLE_KNOWLEDGE_IDS.length);
    for (const id of derived) {
      expect(isSampleKnowledgeId(id, USER_A)).toBe(true);
    }
  });

  it("still recognises legacy base ids without an owner", () => {
    expect(isSampleKnowledgeId(SAMPLE_KNOWLEDGE_IDS[0])).toBe(true);
  });

  it("does not flag another owner's derived id", () => {
    const [derivedForB] = sampleKnowledgeIdsForOwner(USER_B);
    expect(isSampleKnowledgeId(derivedForB, USER_A)).toBe(false);
  });
});
