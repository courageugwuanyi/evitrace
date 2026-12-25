import { Fragment } from "react";
import { Check, Minus } from "@phosphor-icons/react";
import {
  Accordion,
  SectionLabel,
  SiteButton,
  SiteShell,
  useSiteActions,
} from "@/features/marketing/site-shell";

const FREE = [
  "Save work and match it to skills",
  "Your company's skills list or a starter list",
  "Manager confirmation",
  "Report export as a PDF",
];

const TEAM = [
  "Everything in Free",
  "Progress for each engineer in one place",
  "1:1 workspace and team updates",
  "Setup help directly from the founder",
];

const ENTERPRISE = [
  "Everything in Team",
  "Custom skills frameworks across departments",
  "Dedicated onboarding and migration help",
  "Security and legal review",
];

type Cell = boolean | string;

const COMPARISON: Array<{
  group: string;
  rows: Array<{ label: string; free: Cell; team: Cell; enterprise: Cell }>;
}> = [
  {
    group: "Core",
    rows: [
      { label: "Evidence log and knowledge hub", free: true, team: true, enterprise: true },
      { label: "Starter or custom skills list", free: true, team: true, enterprise: true },
      { label: "Objectives and promotion readiness", free: true, team: true, enterprise: true },
      { label: "PDF report export", free: true, team: true, enterprise: true },
    ],
  },
  {
    group: "Team and managers",
    rows: [
      { label: "Manager confirmation", free: true, team: true, enterprise: true },
      { label: "Manager workspace and direct reports", free: false, team: true, enterprise: true },
      { label: "360 peer feedback", free: false, team: true, enterprise: true },
      { label: "Team updates feed", free: false, team: true, enterprise: true },
    ],
  },
  {
    group: "Security and support",
    rows: [
      { label: "Google and Microsoft sign-in", free: true, team: true, enterprise: true },
      { label: "Founder setup help", free: false, team: true, enterprise: true },
      { label: "Custom skills import and onboarding", free: false, team: false, enterprise: true },
      { label: "Security and legal review", free: false, team: false, enterprise: true },
    ],
  },
];

const QUESTIONS = [
  {
    title: "Do I need a credit card for the Free plan?",
    body: "No. Sign in with Google, Microsoft or an email link and start saving work.",
  },
  {
    title: "Will I be charged when I request Team or Enterprise?",
    body: "No. Sending a request only starts the conversation. Nothing is charged today.",
  },
  {
    title: "Can we use our own company skills list?",
    body: "Yes. You can import your own list as CSV or JSON, or start with a built-in starter list.",
  },
];

const PlanList = ({ items }: { items: string[] }) => (
  <ul className="mt-8 space-y-3.5 border-t border-[var(--s-line)] pt-7">
    {items.map((item) => (
      <li key={item} className="flex gap-3 text-[15px] text-[var(--s-body)]">
        <Check size={17} className="mt-0.5 shrink-0 text-[var(--s-ink)]" />
        {item}
      </li>
    ))}
  </ul>
);

const Plans = () => {
  const { onGetStarted, onRequestPilot } = useSiteActions();
  return (
    <div className="mt-14 grid gap-4 lg:grid-cols-3">
      <section className="site-card flex flex-col p-7 sm:p-8">
        <h2 className="text-xl font-medium">Free</h2>
        <p className="mt-1 text-[15px] text-[var(--s-body)]">For individual engineers</p>
        <p className="site-display mt-8 text-5xl sm:text-6xl">$0</p>
        <p className="mt-2 text-sm text-[var(--s-mute)]">Free for individual engineers</p>
        <SiteButton onClick={onGetStarted} className="mt-8 !h-12">
          Start free
        </SiteButton>
        <PlanList items={FREE} />
      </section>
      <section className="site-card flex flex-col p-7 sm:p-8">
        <h2 className="text-xl font-medium">Team</h2>
        <p className="mt-1 text-[15px] text-[var(--s-body)]">For managers and their teams</p>
        <p className="site-display mt-8 text-5xl sm:text-6xl">$12</p>
        <p className="mt-2 text-sm text-[var(--s-mute)]">Per person each month</p>
        <SiteButton variant="secondary" onClick={onRequestPilot} className="mt-8 !h-12">
          Request a team pilot
        </SiteButton>
        <PlanList items={TEAM} />
      </section>
      <section className="site-card flex flex-col p-7 sm:p-8">
        <h2 className="text-xl font-medium">Enterprise</h2>
        <p className="mt-1 text-[15px] text-[var(--s-body)]">For larger engineering orgs</p>
        <p className="site-display mt-8 text-5xl sm:text-6xl">Custom</p>
        <p className="mt-2 text-sm text-[var(--s-mute)]">Tailored to your organisation</p>
        <SiteButton variant="secondary" onClick={onRequestPilot} className="mt-8 !h-12">
          Contact us
        </SiteButton>
        <PlanList items={ENTERPRISE} />
      </section>
    </div>
  );
};

const CellValue = ({ value }: { value: Cell }) => {
  if (typeof value === "string")
    return <span className="text-sm text-[var(--s-ink)]">{value}</span>;
  return value ? (
    <Check size={16} aria-label="Included" className="mx-auto text-[var(--s-ink)]" />
  ) : (
    <Minus size={16} aria-label="Not included" className="mx-auto text-[var(--s-mute)]" />
  );
};

const Comparison = () => (
  <section className="mt-24">
    <h2 className="site-display text-3xl">Compare plans</h2>
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[var(--s-line)] text-sm font-medium text-[var(--s-ink)]">
            <th className="py-4 pr-4 font-medium">Feature</th>
            <th className="w-28 py-4 text-center font-medium">Free</th>
            <th className="w-28 py-4 text-center font-medium">Team</th>
            <th className="w-28 py-4 text-center font-medium">Enterprise</th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON.map(({ group, rows }) => (
            <Fragment key={group}>
              <tr className="border-b border-[var(--s-line)]">
                <th
                  colSpan={4}
                  className="pt-8 pb-3 text-xs font-medium tracking-wide text-[var(--s-mute)]"
                >
                  {group}
                </th>
              </tr>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-[var(--s-line)] text-[15px]">
                  <td className="py-3.5 pr-4 text-[var(--s-body)]">{row.label}</td>
                  <td className="py-3.5 text-center">
                    <CellValue value={row.free} />
                  </td>
                  <td className="py-3.5 text-center">
                    <CellValue value={row.team} />
                  </td>
                  <td className="py-3.5 text-center">
                    <CellValue value={row.enterprise} />
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

export const PricingPage = () => (
  <SiteShell>
    <div className="mx-auto max-w-[1080px] px-5 pb-28 pt-16 sm:px-6 sm:pt-24">
      <SectionLabel>Pricing</SectionLabel>
      <h1 className="site-display mt-4 text-[3rem] sm:text-[4.5rem]">Free to start.</h1>
      <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-[var(--s-body)]">
        Use Evitrace on your own at no cost. Bring your team in when you are ready.
      </p>
      <Plans />
      <Comparison />
      <section className="mt-24 grid gap-8 lg:grid-cols-[1fr_1.9fr]">
        <h2 className="site-display text-3xl">Pricing questions</h2>
        <Accordion items={QUESTIONS} />
      </section>
    </div>
  </SiteShell>
);
