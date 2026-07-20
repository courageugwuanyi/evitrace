/** Allowed product funnel event names (must match DB check constraint). */
export const PRODUCT_EVENT_NAMES = [
  "landing_view",
  "primary_cta_clicked",
  "signup_started",
  "signup_completed",
  "framework_set",
  "evidence_created",
  "weekly_active_log",
  "manager_invite_sent",
  "manager_review_action",
  "paid_beta_requested",
  "extension_installed",
  "track_failed",
] as const;

export type ProductEventName = (typeof PRODUCT_EVENT_NAMES)[number];

export const ANON_ALLOWED_EVENTS: ReadonlySet<ProductEventName> = new Set([
  "landing_view",
  "primary_cta_clicked",
  "signup_started",
  "paid_beta_requested",
  "extension_installed",
]);

export function isProductEventName(value: string): value is ProductEventName {
  return (PRODUCT_EVENT_NAMES as readonly string[]).includes(value);
}

export type RoleIntent =
  | "junior_to_mid"
  | "mid_to_senior"
  | "senior_to_staff"
  | "manager"
  | "other";

export const ROLE_INTENT_VALUES: readonly RoleIntent[] = [
  "junior_to_mid",
  "mid_to_senior",
  "senior_to_staff",
  "manager",
  "other",
] as const;

export function isRoleIntent(value: string): value is RoleIntent {
  return (ROLE_INTENT_VALUES as readonly string[]).includes(value);
}
