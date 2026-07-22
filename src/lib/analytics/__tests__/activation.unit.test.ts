import { describe, expect, it } from "vitest";
import { ANON_ALLOWED_EVENTS, isProductEventName, isRoleIntent } from "@/lib/analytics/events";
import { getPathChip, PATH_CHIPS } from "@/features/home/onboarding/path-chips-data";
import { JUNIOR_MID_STARTER_MATRIX } from "@/features/home/onboarding/junior-mid-starter";
import { getStarterFramework } from "@/features/home/onboarding/starter-frameworks";
import { ROLE_INTENT_VALUES } from "@/lib/analytics/events";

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

describe("role-based starter frameworks", () => {
  it("maps every role intent to a distinct starter with 8–12 categories", () => {
    for (const intent of ROLE_INTENT_VALUES) {
      const starter = getStarterFramework(intent);
      expect(starter.frameworkName.length).toBeGreaterThan(0);
      expect(starter.applyLabel.length).toBeGreaterThan(0);
      expect(starter.switchLabel.length).toBeGreaterThan(0);
      expect(starter.cardBlurb.length).toBeGreaterThan(0);
      const count = Object.keys(starter.matrix.categories).length;
      expect(count).toBeGreaterThanOrEqual(8);
      expect(count).toBeLessThanOrEqual(12);
    }
  });

  it("uses distinct built-in frameworks per engineering IC/manager track", () => {
    expect(getStarterFramework("junior_to_mid").frameworkName).toBe(
      "Mid-level engineer starter skills",
    );
    expect(getStarterFramework("mid_to_senior").frameworkName).toBe(
      "Senior engineer starter skills",
    );
    expect(getStarterFramework("senior_to_staff").frameworkName).toBe(
      "Staff engineer starter skills",
    );
    expect(getStarterFramework("manager").frameworkName).toBe("Engineering manager starter skills");
  });

  it("falls back to the mid-level default for unknown or missing intents", () => {
    expect(getStarterFramework(null).frameworkName).toBe("Mid-level engineer starter skills");
    expect(getStarterFramework("not_a_real_intent").frameworkName).toBe(
      "Mid-level engineer starter skills",
    );
    // "other" reuses the mid-level default framework with neutral copy.
    expect(getStarterFramework("other").frameworkName).toBe("Mid-level engineer starter skills");
    expect(getStarterFramework("other").applyLabel).toBe("Use starter skills");
  });
});
