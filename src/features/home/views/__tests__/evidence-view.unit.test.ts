import { describe, expect, it } from "vitest";
import { matchesEvidenceDateRange } from "../evidence-view";

describe("matchesEvidenceDateRange", () => {
  const now = new Date(2026, 4, 15); // May 15, 2026 (Q2)

  it("matches all dates when range is all", () => {
    expect(matchesEvidenceDateRange("2020-01-01", "all", now)).toBe(true);
    expect(matchesEvidenceDateRange(undefined, "all", now)).toBe(true);
  });

  it("filters Last 7 days accurately", () => {
    expect(matchesEvidenceDateRange("2026-05-15", "Last 7 days", now)).toBe(true);
    expect(matchesEvidenceDateRange("2026-05-08", "Last 7 days", now)).toBe(true);
    expect(matchesEvidenceDateRange("2026-05-07", "Last 7 days", now)).toBe(false);
  });

  it("filters Last 30 days accurately", () => {
    expect(matchesEvidenceDateRange("2026-04-15", "Last 30 days", now)).toBe(true);
    expect(matchesEvidenceDateRange("2026-04-14", "Last 30 days", now)).toBe(false);
  });

  it("filters This quarter accurately", () => {
    expect(matchesEvidenceDateRange("2026-04-01", "This quarter", now)).toBe(true);
    expect(matchesEvidenceDateRange("2026-06-30", "This quarter", now)).toBe(true);
    expect(matchesEvidenceDateRange("2026-03-31", "This quarter", now)).toBe(false);
    expect(matchesEvidenceDateRange("2026-07-01", "This quarter", now)).toBe(false);
  });

  it("returns false for missing or invalid dates when a specific range is active", () => {
    expect(matchesEvidenceDateRange("", "Last 7 days", now)).toBe(false);
    expect(matchesEvidenceDateRange("not-a-date", "Last 30 days", now)).toBe(false);
  });
});
