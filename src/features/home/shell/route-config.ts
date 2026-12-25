export function validateHomeSearch(search: Record<string, unknown>) {
  return {
    tab: typeof search.tab === "string" ? search.tab : undefined,
    section: typeof search.section === "string" ? search.section : undefined,
    action: typeof search.action === "string" ? search.action : undefined,
  };
}

// Keep the homepage head consistent with the canonical brand defined in
// src/routes/__root.tsx. Mismatched titles/descriptions across surfaces send
// conflicting signals to search engines.
const HOME_TITLE = "Evitrace: Career evidence and promotion tracking for engineers";
const HOME_DESCRIPTION =
  "Evitrace helps engineers save day-to-day work, match it to the skills their company uses for promotions, and review proof with their manager before review season.";

export function homeRouteHead() {
  return {
    meta: [
      { title: HOME_TITLE },
      { name: "description", content: HOME_DESCRIPTION },
      { property: "og:title", content: HOME_TITLE },
      { property: "og:description", content: HOME_DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://getevitrace.com/" }],
  };
}
