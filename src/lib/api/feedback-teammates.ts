// Pure helpers for 360 feedback teammate eligibility.
// Mirrors public.is_feedback_teammate / same-manager peer cohort in Postgres.

export type FeedbackTeamRelationship = {
  engineerId: string;
  managerId: string;
  relationType: "direct_manager" | "skip_level";
  status: "active" | "in_handover" | "archived";
};

const isActiveDirectManager = (row: FeedbackTeamRelationship): boolean =>
  row.relationType === "direct_manager" &&
  (row.status === "active" || row.status === "in_handover");

/**
 * People a user can request 360 feedback from:
 * - their direct manager
 * - engineers they directly manage
 * - peer engineers who share the same direct manager
 */
export const collectFeedbackTeammateIds = (
  relationships: FeedbackTeamRelationship[],
  userId: string,
): string[] => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return [];

  const activeDirect = relationships.filter(isActiveDirectManager);
  const teammateIds = new Set<string>();

  for (const row of activeDirect) {
    if (row.engineerId === normalizedUserId) {
      teammateIds.add(row.managerId);
    }
    if (row.managerId === normalizedUserId) {
      teammateIds.add(row.engineerId);
    }
  }

  const myManagerIds = new Set(
    activeDirect
      .filter((row) => row.engineerId === normalizedUserId)
      .map((row) => row.managerId),
  );

  if (myManagerIds.size > 0) {
    for (const row of activeDirect) {
      if (myManagerIds.has(row.managerId) && row.engineerId !== normalizedUserId) {
        teammateIds.add(row.engineerId);
      }
    }
  }

  teammateIds.delete(normalizedUserId);
  return Array.from(teammateIds).sort();
};

export const isFeedbackTeammate = (
  relationships: FeedbackTeamRelationship[],
  userId: string,
  targetUserId: string,
): boolean => {
  const normalizedTarget = targetUserId.trim();
  if (!normalizedTarget || normalizedTarget === userId.trim()) return false;
  return collectFeedbackTeammateIds(relationships, userId).includes(normalizedTarget);
};
