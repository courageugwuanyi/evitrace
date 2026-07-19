const KNOWLEDGE_PIN_URL_PREFIX = "evitrace://knowledge/";
const REPORT_PIN_URL_PREFIX = "evitrace://report/";

export function buildKnowledgePinUrl(knowledgeId: string): string {
  return `${KNOWLEDGE_PIN_URL_PREFIX}${knowledgeId}`;
}

export function parsePinnedKnowledgeId(url?: string | null): string | null {
  if (!url) return null;
  const normalized = url.trim();
  if (!normalized.startsWith(KNOWLEDGE_PIN_URL_PREFIX)) return null;
  const knowledgeId = normalized.slice(KNOWLEDGE_PIN_URL_PREFIX.length).trim();
  return knowledgeId.length > 0 ? knowledgeId : null;
}

export function buildReportPinUrl(assessmentId: string): string {
  return `${REPORT_PIN_URL_PREFIX}${assessmentId}`;
}

export function parsePinnedReportId(url?: string | null): string | null {
  if (!url) return null;
  const normalized = url.trim();
  if (!normalized.startsWith(REPORT_PIN_URL_PREFIX)) return null;
  const assessmentId = normalized.slice(REPORT_PIN_URL_PREFIX.length).trim();
  return assessmentId.length > 0 ? assessmentId : null;
}

export function isHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}
