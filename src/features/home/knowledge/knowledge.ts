import { normalizeReferenceLinks, urlsInText } from "@/features/home/shared/text-utils";
import { isSampleKnowledgeId } from "@/features/home/knowledge/knowledge-samples";

export type KnowledgeLinkDisplayMode = "embed" | "link";

export type KnowledgeReferenceLink = {
  url: string;
  displayMode: KnowledgeLinkDisplayMode;
};

export type KnowledgeHubItem = {
  id: string;
  createdAt: string;
  challenge: string;
  lesson: string;
  referenceLinks: KnowledgeReferenceLink[];
  isSample?: boolean;
};

export type KnowledgeItemRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  reference_links: unknown;
  created_at?: string;
};

/** New reference links default to embed; unsupported hosts fall back to link chips in the UI. */
export const defaultDisplayModeForUrl = (_url: string): KnowledgeLinkDisplayMode => "embed";

export const normalizeKnowledgeReferenceLinks = (
  links: unknown,
): KnowledgeReferenceLink[] => {
  if (!Array.isArray(links)) return [];

  const normalized: KnowledgeReferenceLink[] = [];
  const seen = new Set<string>();

  for (const entry of links) {
    let url = "";
    let displayMode: KnowledgeLinkDisplayMode | undefined;

    if (typeof entry === "string") {
      url = entry.trim();
    } else if (entry && typeof entry === "object") {
      const record = entry as Record<string, unknown>;
      if (typeof record.url === "string") url = record.url.trim();
      if (record.displayMode === "embed" || record.displayMode === "link") {
        displayMode = record.displayMode;
      }
    }

    if (!/^https?:\/\/\S+\.\S+/i.test(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    normalized.push({
      url,
      displayMode: displayMode ?? defaultDisplayModeForUrl(url),
    });
  }

  return normalized;
};

export const knowledgeReferenceUrls = (links: KnowledgeReferenceLink[]): string[] =>
  links.map((link) => link.url);

export function parseKnowledgeItemRow(item: KnowledgeItemRow): KnowledgeHubItem | null {
  const challenge = (item.title ?? "").trim();
  const lesson = (item.description ?? "").trim();
  const linkedReferences = normalizeKnowledgeReferenceLinks(item.reference_links);
  const lessonUrls = normalizeReferenceLinks(urlsInText(lesson)).map((url) => ({
    url,
    displayMode: defaultDisplayModeForUrl(url),
  }));
  const mergedByUrl = new Map<string, KnowledgeReferenceLink>();
  for (const link of [...linkedReferences, ...lessonUrls]) {
    if (!mergedByUrl.has(link.url)) mergedByUrl.set(link.url, link);
  }
  const mergedReferenceLinks = Array.from(mergedByUrl.values());
  if (!challenge && !lesson) return null;
  return {
    id: item.id,
    createdAt: item.created_at ?? new Date().toISOString(),
    challenge,
    lesson,
    referenceLinks: mergedReferenceLinks,
    ...(isSampleKnowledgeId(item.id, item.user_id) ? { isSample: true } : {}),
  };
}
