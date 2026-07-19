import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

const STORAGE_KEY = "evitrace.dismissedSamplePinnedIds";

const readPersistedDismissedSamplePinnedIds = (): string[] => {
  if (typeof window === "undefined") return [];
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
  } catch {
    return [];
  }
};

export const isSamplePinnedResourceId = (pinId: string): boolean =>
  pinId.startsWith("sample-pin-");

type UseDismissedSamplePinnedIdsResult = {
  dismissedSamplePinnedIds: string[];
  setDismissedSamplePinnedIds: Dispatch<SetStateAction<string[]>>;
  dismissSamplePinnedId: (pinId: string) => void;
};

export const useDismissedSamplePinnedIds = (): UseDismissedSamplePinnedIdsResult => {
  const [dismissedSamplePinnedIds, setDismissedSamplePinnedIds] = useState<string[]>(
    readPersistedDismissedSamplePinnedIds,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dismissedSamplePinnedIds));
  }, [dismissedSamplePinnedIds]);

  const dismissSamplePinnedId = (pinId: string) => {
    setDismissedSamplePinnedIds((ids) => (ids.includes(pinId) ? ids : [...ids, pinId]));
  };

  return {
    dismissedSamplePinnedIds,
    setDismissedSamplePinnedIds,
    dismissSamplePinnedId,
  };
};
