import { describe, expect, it } from "vitest";

import { deriveEngineerStatus } from "@/features/home/components/ManagerDashboardView";
import type { ManagerTeamOverviewItem } from "@/lib/api/manager-invites.functions";

const baseEngineer = (
  overrides: Partial<ManagerTeamOverviewItem> = {},
): ManagerTeamOverviewItem => ({
  engineerId: "eng-1",
  fullName: "Alex Engineer",
  currentTitle: "Software Engineer",
  avatarUrl: null,
  pendingReviewsCount: 0,
  lastActivityAt: null,
  completedObjectivesCount: 1,
  totalObjectivesCount: 2,
  promotionReadinessIndex: 40,
  relationshipStatus: "active",
  ...overrides,
});

describe("deriveEngineerStatus", () => {
  it("marks calibration-ready engineers", () => {
    expect(deriveEngineerStatus(baseEngineer({ promotionReadinessIndex: 72 }))).toEqual({
      label: "Calibration ready",
      tone: "success",
    });
  });

  it("marks engineers with pending reviews", () => {
    expect(
      deriveEngineerStatus(
        baseEngineer({ pendingReviewsCount: 2, promotionReadinessIndex: 40 }),
      ),
    ).toEqual({
      label: "Needs review",
      tone: "warning",
    });
  });

  it("defaults to tracking", () => {
    expect(deriveEngineerStatus(baseEngineer())).toEqual({
      label: "Tracking",
      tone: "neutral",
    });
  });
});
