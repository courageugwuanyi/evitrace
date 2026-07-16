import { describe, expect, it } from "vitest";

import { notificationContent } from "../notification-copy";

describe("notificationContent", () => {
  it("uses action-first titles for objectives", () => {
    expect(notificationContent.objectiveSubmitted("Ship latency dashboard").title).toBe(
      "Objective submitted",
    );
    expect(notificationContent.objectiveApproved("Ship latency dashboard").description).toContain(
      "Ship latency dashboard",
    );
    expect(notificationContent.objectiveApproved("Ship latency dashboard").description).not.toContain(
      "growth metric",
    );
  });

  it("keeps evidence copy tied to the reviewed artifact", () => {
    const content = notificationContent.evidenceReviewed("Auth hardening notes");
    expect(content.title).toBe("Evidence reviewed");
    expect(content.description).toBe('"Auth hardening notes" was marked reviewed.');
  });

  it("uses Assessment naming instead of readiness report", () => {
    expect(notificationContent.assessmentSubmitted("Ada Lovelace").title).toBe(
      "Assessment submitted",
    );
    expect(notificationContent.assessmentSubmitted("Ada Lovelace").description).toContain(
      "assessment",
    );
    expect(notificationContent.assessmentSubmitted("Ada Lovelace").description).not.toContain(
      "readiness report",
    );
    expect(notificationContent.assessmentFinalized().title).toBe("Assessment finalized");
  });

  it("includes the pinned resource title", () => {
    const content = notificationContent.resourcePinned("On-call runbook");
    expect(content.title).toBe("Resource pinned");
    expect(content.description).toContain("On-call runbook");
  });

  it("only describes business case status by action", () => {
    expect(notificationContent.businessCaseSubmitted("Staff Engineer").title).toBe(
      "Business case submitted",
    );
    expect(notificationContent.businessCaseApproved("Staff Engineer").description).toContain(
      "Staff Engineer",
    );
  });
});
