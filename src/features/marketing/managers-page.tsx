import { Link } from "@tanstack/react-router";
import {
  SectionLabel,
  SiteButton,
  SiteShell,
  useSiteActions,
} from "@/features/marketing/site-shell";

const POINTS = [
  {
    title: "See examples as they happen",
    body: "Engineers save work during the quarter. You see it next to the skill it supports, with a link to the original.",
  },
  {
    title: "Agree in your 1:1s",
    body: "Confirm that an example fits, or say it does not. Both of you know where things stand before the review.",
  },
  {
    title: "Spot the gaps early",
    body: "Each engineer's readiness view shows which skills have proof and which still need a chance to show it.",
  },
  {
    title: "Share with the team",
    body: "Post resources, ideas and notes in one feed that every connected engineer can read.",
  },
];

const Hero = () => {
  const { onRequestPilot } = useSiteActions();
  return (
    <>
      <SectionLabel>For managers</SectionLabel>
      <h1 className="site-display mt-4 max-w-[15ch] text-[3rem] sm:text-[4.5rem]">
        Reviews built on examples.
      </h1>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-[var(--s-body)]">
        Support a promotion with work you have already seen and agreed on, not a story rebuilt from
        memory.
      </p>
      <div className="mt-9 flex flex-wrap items-center gap-5">
        <SiteButton onClick={onRequestPilot} className="!h-12 !px-6">
          Request a team pilot
        </SiteButton>
        <Link
          to="/pricing"
          className="text-[15px] font-medium underline decoration-[var(--s-line-strong)] underline-offset-[6px] hover:decoration-[var(--s-ink)]"
        >
          See pricing
        </Link>
      </div>
    </>
  );
};

export const ManagersPage = () => (
  <SiteShell>
    <div className="mx-auto max-w-[1080px] px-5 pb-28 pt-16 sm:px-6 sm:pt-24">
      <Hero />
      <dl className="mt-20 border-t border-[var(--s-line)]">
        {POINTS.map((point) => (
          <div
            key={point.title}
            className="grid gap-2 border-b border-[var(--s-line)] py-8 md:grid-cols-[1fr_1.4fr] md:gap-10"
          >
            <dt className="text-xl font-medium">{point.title}</dt>
            <dd className="max-w-[58ch] text-base leading-relaxed text-[var(--s-body)]">
              {point.body}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  </SiteShell>
);
