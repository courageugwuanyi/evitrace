import { describe, expect, it } from "vitest";
import {
  draftToCategoryMatrix,
  parseCategoryCsv,
  parseCategoryJson,
} from "@/features/home/settings/category-framework";
import {
  defaultDisplayModeForUrl,
  normalizeKnowledgeReferenceLinks,
  parseKnowledgeItemRow,
} from "@/features/home/knowledge/knowledge";
import { resolveEmbeddableMedia } from "@/features/home/shared/text-utils";
import { parsePinnedReportId, buildReportPinUrl } from "@/features/home/shared/pinned-resource-targets";
import { buildVisiblePinnedResources } from "@/features/home/shell/selectors/home-route-selectors";

describe("category-framework helpers", () => {
  it("parses CSV category/subcategory rows", () => {
    const draft = parseCategoryCsv(`category,subcategory
A,One
A,Two
B,Three
`);
    expect(draft?.categories).toHaveLength(2);
    expect(draft?.categories[0].items).toEqual(["One", "Two"]);
  });

  it("builds category-root matrix from draft", () => {
    const matrix = draftToCategoryMatrix({
      categories: [{ name: " Delivery ", items: [" Ship ", "", "Own"] }],
    });
    expect(matrix.categories.Delivery.items).toEqual(["Ship", "Own"]);
  });

  it("parses category JSON shape", () => {
    const draft = parseCategoryJson({
      categories: {
        Security: { items: ["Threat model"] },
      },
    });
    expect(draft?.categories[0]).toEqual({ name: "Security", items: ["Threat model"] });
  });
});

describe("knowledge reference links", () => {
  it("defaults new reference links to embed", () => {
    expect(defaultDisplayModeForUrl("https://www.youtube.com/watch?v=abc123")).toBe("embed");
    expect(defaultDisplayModeForUrl("https://example.com/doc")).toBe("embed");
  });

  it("normalizes mixed string and object reference links", () => {
    const links = normalizeKnowledgeReferenceLinks([
      "https://www.youtube.com/watch?v=abc123xyz",
      { url: "https://example.com/a", displayMode: "link" },
    ]);
    expect(links).toHaveLength(2);
    expect(links[0].displayMode).toBe("embed");
    expect(links[1].displayMode).toBe("link");
  });

  it("marks deterministic sample knowledge ids", () => {
    const item = parseKnowledgeItemRow({
      id: "00000000-0000-4000-8000-000000003001",
      user_id: "user",
      title: "Sample",
      description: "Lesson",
      reference_links: [],
    });
    expect(item?.isSample).toBe(true);
  });
});

describe("embed + report deep links", () => {
  it("resolves youtube and google embeds", () => {
    expect(resolveEmbeddableMedia("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.kind).toBe(
      "youtube",
    );
    expect(
      resolveEmbeddableMedia(
        "https://docs.google.com/document/d/1h_0CBwlhcvUVPZUnPFht4NmXJSwe3l1PsW5H4xzh3xg/edit",
      )?.kind,
    ).toBe("google");
  });

  it("builds and parses report pin urls", () => {
    const url = buildReportPinUrl("REV-2026-Q2");
    expect(parsePinnedReportId(url)).toBe("REV-2026-Q2");
  });
});

describe("dismissed sample pinned resources", () => {
  it("filters dismissed sample pins from the visible list", () => {
    const workspaceId = "11111111-1111-4111-8111-111111111111";
    const visible = buildVisiblePinnedResources({
      activeWorkspaceId: workspaceId,
      pinnedResources: [],
      includeSamplePinnedResources: true,
      dismissedSamplePinnedIds: [`sample-pin-report-${workspaceId}`],
    });
    expect(visible.some((pin) => pin.id.includes("sample-pin-report"))).toBe(false);
    expect(visible.some((pin) => pin.id.includes("sample-pin-knowledge"))).toBe(true);
  });
});
