import { createFileRoute } from "@tanstack/react-router";
import { ManagersPage } from "@/features/marketing/managers-page";

const TITLE = "Evitrace for managers";
const DESCRIPTION =
  "Confirm examples of work with your engineers during the quarter and go into reviews with proof you already agree on.";

export const Route = createFileRoute("/for-managers")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "https://getevitrace.com/for-managers" }],
  }),
  component: ManagersPage,
});
