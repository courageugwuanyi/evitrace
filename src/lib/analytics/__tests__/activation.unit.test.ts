import { describe, expect, it } from "vitest";
import {
  ANON_ALLOWED_EVENTS,
  isProductEventName,
  isRoleIntent,
} from "@/lib/analytics/events";
import { getPathChip, PATH_CHIPS } from "@/features/home/onboarding/path-chips-data";
import { JUNIOR_MID_STARTER_MATRIX } from "@/features/home/onboarding/junior-mid-starter";

describe("product event allowlist", () => {
  it("accepts designed funnel events", () => {
    expect(isProductEventName("landing_view")).toBe(true);
    expect(isProductEventName("framework_set")).toBe(true);
    expect(isProductEventName("not_a_real_event")).toBe(false);
  });

  it("limits anon inserts to pre-auth events", () => {
    expect(ANON_ALLOWED_EVENTS.has("landing_view")).toBe(true);
    expect(ANON_ALLOWED_EVENTS.has("framework_set")).toBe(false);
  });
});

describe("role intent path chips", () => {
  it("covers wedge enums", () => {
    expect(PATH_CHIPS.some((c) => c.id === "junior_to_mid")).toBe(true);
    expect(isRoleIntent("junior_to_mid")).toBe(true);
    expect(isRoleIntent("nope")).toBe(false);
  });

  it("maps chips to level hints", () => {
    const chip = getPathChip("junior_to_mid");
    expect(chip.currentLevel.length).toBeGreaterThan(0);
    expect(chip.targetLevel.length).toBeGreaterThan(0);
  });
});

describe("junior mid starter template", () => {
  it("has 8–12 competency categories", () => {
    const count = Object.keys(JUNIOR_MID_STARTER_MATRIX.categories).length;
    expect(count).toBeGreaterThanOrEqual(8);
    expect(count).toBeLessThanOrEqual(12);
  });
});
