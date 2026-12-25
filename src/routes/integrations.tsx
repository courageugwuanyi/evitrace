import { createFileRoute } from "@tanstack/react-router";
import { IntegrationsPage } from "@/features/marketing/integrations-page";

const TITLE = "Integrations | Evitrace";
const DESCRIPTION =
  "Save work with the Evitrace Chrome extension today. Connections for coding tools, work tools and a desktop app are coming soon.";

export const Route = createFileRoute("/integrations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "https://getevitrace.com/integrations" }],
  }),
  component: IntegrationsPage,
});
