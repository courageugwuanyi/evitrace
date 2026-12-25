import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/features/marketing/pricing-page";

const TITLE = "Pricing | Evitrace";
const DESCRIPTION =
  "Evitrace is free for individual engineers during the beta. Teams can request a pilot at a planned $12 per person each month.";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: "https://getevitrace.com/pricing" }],
  }),
  component: PricingPage,
});
