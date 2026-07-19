import { describe, expect, it } from "vitest";
import {
  collectFeedbackTeammateIds,
  isFeedbackTeammate,
  type FeedbackTeamRelationship,
} from "@/lib/api/feedback-teammates";

const active = (
  engineerId: string,
  managerId: string,
): FeedbackTeamRelationship => ({
  engineerId,
  managerId,
  relationType: "direct_manager",
  status: "active",
});

describe("collectFeedbackTeammateIds", () => {
  it("includes peers and the shared manager when engineers connect to the same manager", () => {
    const relationships = [
      active("A", "E"),
      active("B", "E"),
      active("C", "E"),
      active("D", "E"),
    ];

    expect(collectFeedbackTeammateIds(relationships, "A")).toEqual(["B", "C", "D", "E"]);
    expect(collectFeedbackTeammateIds(relationships, "B")).toEqual(["A", "C", "D", "E"]);
    expect(collectFeedbackTeammateIds(relationships, "E")).toEqual(["A", "B", "C", "D"]);
  });

  it("does not include peers under a different manager", () => {
    const relationships = [active("A", "E"), active("B", "E"), active("X", "Other")];

    expect(collectFeedbackTeammateIds(relationships, "A")).toEqual(["B", "E"]);
    expect(isFeedbackTeammate(relationships, "A", "X")).toBe(false);
  });

  it("ignores archived and skip-level relationships for peer discovery", () => {
    const relationships: FeedbackTeamRelationship[] = [
      active("A", "E"),
      {
        engineerId: "B",
        managerId: "E",
        relationType: "direct_manager",
        status: "archived",
      },
      {
        engineerId: "C",
        managerId: "E",
        relationType: "skip_level",
        status: "active",
      },
      {
        engineerId: "D",
        managerId: "E",
        relationType: "direct_manager",
        status: "in_handover",
      },
    ];

    expect(collectFeedbackTeammateIds(relationships, "A")).toEqual(["D", "E"]);
  });

  it("returns an empty list when the user has no manager-linked team", () => {
    expect(collectFeedbackTeammateIds([active("B", "E")], "A")).toEqual([]);
  });
});
