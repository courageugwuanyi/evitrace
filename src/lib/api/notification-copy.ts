import type { NotificationType } from "./notifications";

export type NotificationContent = {
  type: NotificationType;
  title: string;
  description: string;
};

const MAX_TITLE_CHARS = 80;
const MAX_SNIPPET_CHARS = 96;

const truncate = (value: string, maxChars: number): string => {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars - 1).trimEnd()}…`;
};

const quoted = (value: string, maxChars = MAX_TITLE_CHARS): string =>
  `"${truncate(value, maxChars)}"`;

/**
 * Canonical action-first notification copy.
 * Keep titles short verbs/outcomes; put entity names in the description.
 */
export const notificationContent = {
  objectiveSubmitted: (objectiveTitle: string): NotificationContent => ({
    type: "objective",
    title: "Objective submitted",
    description: `${quoted(objectiveTitle)} is awaiting your approval.`,
  }),

  objectiveApproved: (objectiveTitle: string): NotificationContent => ({
    type: "objective",
    title: "Objective approved",
    description: `${quoted(objectiveTitle)} was approved.`,
  }),

  objectiveCompleted: (objectiveTitle: string): NotificationContent => ({
    type: "objective",
    title: "Objective completed",
    description: `${quoted(objectiveTitle)} was marked completed.`,
  }),

  evidenceAwaitingReview: (evidenceTitle: string): NotificationContent => ({
    type: "evidence",
    title: "Evidence awaiting review",
    description: `${quoted(evidenceTitle)} is awaiting your review.`,
  }),

  evidenceReviewed: (evidenceTitle: string): NotificationContent => ({
    type: "evidence",
    title: "Evidence reviewed",
    description: `${quoted(evidenceTitle)} was marked reviewed.`,
  }),

  evidenceNoteAdded: (evidenceTitle: string): NotificationContent => ({
    type: "evidence",
    title: "Evidence note added",
    description: `Your manager added a note on ${quoted(evidenceTitle)}.`,
  }),

  assessmentSubmitted: (engineerName: string): NotificationContent => ({
    type: "assessment",
    title: "Assessment submitted",
    description: `${truncate(engineerName, MAX_TITLE_CHARS)} submitted their assessment for review.`,
  }),

  assessmentFinalized: (): NotificationContent => ({
    type: "assessment",
    title: "Assessment finalized",
    description: "Your manager finalized your assessment.",
  }),

  managerFeedbackAdded: (feedbackSnippet: string): NotificationContent => ({
    type: "feedback",
    title: "Manager feedback added",
    description: `Your manager left feedback: ${quoted(feedbackSnippet, MAX_SNIPPET_CHARS)}.`,
  }),

  peerFeedbackRequested: (): NotificationContent => ({
    type: "feedback",
    title: "Peer feedback requested",
    description: "A teammate asked for your feedback.",
  }),

  peerFeedbackSubmitted: (): NotificationContent => ({
    type: "feedback",
    title: "Peer feedback submitted",
    description: "A teammate submitted feedback for you.",
  }),

  resourcePinned: (resourceTitle: string): NotificationContent => ({
    type: "auto_capture",
    title: "Resource pinned",
    description: `${quoted(resourceTitle)} was pinned to your workspace.`,
  }),

  businessCaseSubmitted: (targetRoleTitle?: string): NotificationContent => ({
    type: "business_case",
    title: "Business case submitted",
    description: targetRoleTitle?.trim()
      ? `A business case for ${quoted(targetRoleTitle)} was submitted.`
      : "A business case was submitted.",
  }),

  businessCaseApproved: (targetRoleTitle?: string): NotificationContent => ({
    type: "business_case",
    title: "Business case approved",
    description: targetRoleTitle?.trim()
      ? `Your business case for ${quoted(targetRoleTitle)} was approved.`
      : "Your business case was approved.",
  }),

  businessCaseCommented: (): NotificationContent => ({
    type: "business_case",
    title: "Business case commented",
    description: "A comment was added on your business case.",
  }),

  businessCaseSkipLevelCommented: (): NotificationContent => ({
    type: "business_case",
    title: "Business case commented",
    description: "A skip-level manager commented on a team business case.",
  }),

  teamUpdateShared: (title: string, kindLabel: string): NotificationContent => ({
    type: "team",
    title: "Team update shared",
    description: `Your manager shared a ${kindLabel}: ${quoted(title)}.`,
  }),
} as const;
