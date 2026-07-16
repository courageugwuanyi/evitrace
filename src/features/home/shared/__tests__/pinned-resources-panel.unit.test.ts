import { describe, expect, it } from "vitest";
import { getPinnedResourceTypeMeta } from "@/features/home/shared/pinned-resources-panel";

describe("getPinnedResourceTypeMeta", () => {
  it("labels evidence pins", () => {
    expect(getPinnedResourceTypeMeta("evidence").label).toBe("Evidence");
  });

  it("labels objective pins", () => {
    expect(getPinnedResourceTypeMeta("objective").label).toBe("Objective");
  });

  it("labels generic pins as links", () => {
    expect(getPinnedResourceTypeMeta("generic").label).toBe("Link");
  });
});
