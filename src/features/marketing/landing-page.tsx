import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  Check,
  FilePdf,
  ListChecks,
  LockKey,
  SignIn,
  type Icon,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/components/brand-logo";
import { ConnectOptions } from "@/features/connect/connect-options";
import { ToolBrandMark, type ToolBrandName } from "@/features/marketing/brand-tool-icons";
import {
  Accordion,
  ClosingCta,
  SectionLabel,
  SiteButton,
  SiteShell,
  useSiteActions,
  type SiteActions,
} from "@/features/marketing/site-shell";
import { SiteWalkthrough, type WalkStep } from "@/features/marketing/site-walkthrough";
import { StepArt, TraceStack } from "@/features/marketing/trace-art";

type LandingPageProps = {
  onLogin: () => void;
  onGetStarted: () => void;
  onRequestPaidBeta: () => void;
};

const TOOLS: ToolBrandName[] = [
  "GitHub",
  "Jira",
  "Slack",
  "Confluence",
  "GitLab",
  "Bitbucket",
  "PagerDuty",
  "Notion",
  "Teams",
];

const STEPS: Array<{
  art: "skills" | "save" | "review";
  title: string;
  body: string;
  opens: WalkStep;
}> = [
  {
    art: "save",
    title: "Save your work",
    body: "Keep a short note and a link while the week is still fresh.",
    opens: "save",
  },
  {
    art: "skills",
    title: "Match it to skills",
    body: "Use your company's skills list, or a starter list for your next job level.",
    opens: "match",
  },
  {
    art: "review",
    title: "Bring it to your review",
    body: "Your manager confirms the examples, and you export the report.",
    opens: "share",
  },
];

const KINDS = [
  {
    title: "Incidents you handled",
    body: "What broke, what you did, and what changed afterwards.",
  },
  {
    title: "People you helped",
    body: "Mentoring and reviews that never show up in a ticket.",
  },
  {
    title: "Lessons you learned",
    body: "The problem, the fix, and the links worth keeping.",
  },
  {
    title: "Feedback from teammates",
    body: "Ask for it in the app and keep it next to your work.",
  },
];

const AUDIENCE = [
  {
    title: "Engineers going for the next level",
    body: "See which skills already have proof and which still need an example, long before the review opens.",
  },
  {
    title: "Engineers who do quiet work",
    body: "Mentoring, incident response and clean-up are easy to forget. Save them the week they happen.",
  },
  {
    title: "Managers preparing reviews",
    body: "Confirm examples with each engineer during the quarter, so you are not rebuilding the story at the end.",
  },
];

/** Every line here must be true of the product today. Add customer names only with permission. */
const TRUST_FACTS: Array<{ icon: Icon; title: string; body: string }> = [
  {
    icon: LockKey,
    title: "Private by default",
    body: "Your manager sees your saved work only after you are connected.",
  },
  {
    icon: SignIn,
    title: "Work account sign-in",
    body: "Use your Google or Microsoft account. There is no new password to manage.",
  },
  {
    icon: ListChecks,
    title: "Your own standards",
    body: "Import your company's skills list, or begin with one of four starter lists.",
  },
  {
    icon: FilePdf,
    title: "Yours to take",
    body: "Export your report as a PDF whenever you need it.",
  },
];

const QUESTIONS = [
  {
    title: "What is Evitrace?",
    body: "A place to save the work you do, match it to the skills your company looks for, and bring it to your review.",
  },
  {
    title: "Do I need my manager to join?",
    body: "No. You can save work and match skills on your own. Invite your manager when you want them to confirm examples.",
  },
  {
    title: "Can I use my company's skills list?",
    body: "Yes. Import your own list, or begin with a starter list for a mid-level, senior, staff or manager role.",
  },
  {
    title: "Can I take my report with me?",
    body: "Yes. You can export your report as a PDF whenever you need it.",
  },
  {
    title: "What does it cost?",
    body: "Evitrace is free for individual engineers during the beta, and you do not need a credit card.",
  },
];

const wrap = "mx-auto max-w-[1180px] px-5 sm:px-6";
const heading = "site-display text-[2.5rem] sm:text-[3.5rem]";

const Hero = () => {
  const { onGetStarted } = useSiteActions();
  return (
    <section
      className={`${wrap} grid items-center gap-10 pb-16 pt-14 lg:min-h-[640px] lg:grid-cols-[1.05fr_1fr] lg:pt-10`}
    >
      <div>
        <h1 className="site-display text-[3rem] sm:text-[4.5rem]">
          Save the work <span className="text-[var(--s-mute)]">you already do.</span>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-[var(--s-body)]">
          Match it to the skills that get you promoted, and walk into your review with proof instead
          of memory.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <SiteButton onClick={onGetStarted} className="!h-12 !px-6">
            Start free
            <ArrowRight size={16} />
          </SiteButton>
          <a
            href="#try"
            className="inline-flex h-12 items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-[var(--s-body)] transition-colors hover:text-[var(--s-ink)]"
          >
            Try the walkthrough
            <ArrowDown size={16} />
          </a>
        </div>
      </div>
      <TraceStack />
    </section>
  );
};

const LandingContent = () => {
  const [step, setStep] = useState<WalkStep>("save");

  return (
    <>
      <Hero />

      <section className={wrap} aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="text-sm text-[var(--s-mute)]">
          Save work from the tools your team already uses
        </h2>
        <ul className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-[14px] border border-[var(--s-line)] bg-[var(--s-line)] lg:grid-cols-9">
          {TOOLS.map((name) => (
            <li
              key={name}
              className="flex flex-col items-center justify-center gap-3 bg-[var(--s-card)] px-2 py-6 text-[13px] text-[var(--s-body)] sm:text-sm"
            >
              <ToolBrandMark name={name} size={24} />
              {name}
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className={`${wrap} scroll-mt-16 pt-24 sm:pt-32`}>
        <SectionLabel>How it works</SectionLabel>
        <h2 className={`${heading} mt-4`}>From this week to your review.</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map((item) => (
            <a
              key={item.title}
              href="#try"
              onClick={() => setStep(item.opens)}
              className="site-card site-card-link group flex flex-col p-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--s-ink)] sm:p-7"
            >
              <div className="pb-8 pt-4">
                <StepArt kind={item.art} />
              </div>
              <h3 className="text-xl font-medium">{item.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--s-body)]">{item.body}</p>
              <span className="mt-auto flex items-center gap-1.5 pt-6 text-sm text-[var(--s-mute)] transition-colors group-hover:text-[var(--s-ink)]">
                Try this step
                <ArrowDown
                  size={14}
                  className="transition-transform group-hover:translate-y-0.5 motion-reduce:transition-none"
                />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section id="try" className={`${wrap} scroll-mt-16 pt-24 sm:pt-32`}>
        <div className="mb-10 grid items-end gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionLabel>Walkthrough</SectionLabel>
            <h2 className={`${heading} mt-4 max-w-[14ch]`}>Follow one win to the finish.</h2>
          </div>
          <p className="max-w-[42ch] text-base leading-relaxed text-[var(--s-body)]">
            Click through it. Your choices carry from one step to the next, just like in the app.
          </p>
        </div>
        <SiteWalkthrough step={step} onStep={setStep} />
      </section>

      <section id="save" className={`${wrap} scroll-mt-16 pt-24 sm:pt-32`}>
        <SectionLabel>What you can save</SectionLabel>
        <h2 className={`${heading} mt-4`}>More than what you shipped.</h2>
        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div className="site-card flex flex-col justify-between gap-12 p-7 sm:p-9">
            <div className="space-y-2.5" aria-hidden>
              {[
                "Design doc for the new billing flow",
                "Merged the search rewrite",
                "Cut the nightly job from hours to minutes",
              ].map((title, index) => (
                <div
                  key={title}
                  className="flex items-center gap-3 rounded-[10px] border border-[var(--s-line)] bg-[var(--s-raised)] px-4 py-3.5 text-[15px]"
                  style={{ marginLeft: index * 18, marginRight: (2 - index) * 18 }}
                >
                  <Check size={16} className="shrink-0 text-[var(--s-green)]" />
                  <span className="truncate">{title}</span>
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-2xl font-medium">Work you shipped</h3>
              <p className="mt-2 max-w-[44ch] text-base leading-relaxed text-[var(--s-body)]">
                Code, design docs and projects, each with a link back to the original.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {KINDS.map((kind) => (
              <div key={kind.title} className="site-card flex flex-col justify-end p-6 sm:min-h-52">
                <h3 className="text-lg font-medium">{kind.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--s-body)]">{kind.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="connect"
        className={`${wrap} grid scroll-mt-16 gap-10 pt-24 sm:pt-32 lg:grid-cols-[1fr_1.15fr]`}
      >
        <div>
          <SectionLabel>Integrations</SectionLabel>
          <h2 className={`${heading} mt-4 max-w-[12ch]`}>Works where you work.</h2>
          <p className="mt-6 max-w-[40ch] text-base leading-relaxed text-[var(--s-body)]">
            Save in the web app or with the Chrome extension today. Coding tools, work tools and a
            desktop app are on the way.
          </p>
          <Link
            to="/integrations"
            className="mt-7 inline-flex items-center gap-2 text-[15px] font-medium underline decoration-[var(--s-line-strong)] underline-offset-[6px] hover:decoration-[var(--s-ink)]"
          >
            See all integrations
            <ArrowRight size={15} />
          </Link>
        </div>
        <ConnectOptions />
      </section>

      <section
        id="who"
        className={`${wrap} grid scroll-mt-16 gap-10 pt-24 sm:pt-32 lg:grid-cols-[1fr_1.15fr]`}
      >
        <div>
          <SectionLabel>Who it's for</SectionLabel>
          <h2 className={`${heading} mt-4 max-w-[12ch]`}>For people who do the work.</h2>
          <Link
            to="/for-managers"
            className="mt-7 inline-flex items-center gap-2 text-[15px] font-medium underline decoration-[var(--s-line-strong)] underline-offset-[6px] hover:decoration-[var(--s-ink)]"
          >
            See Evitrace for managers
            <ArrowRight size={15} />
          </Link>
        </div>
        <Accordion items={AUDIENCE} />
      </section>

      <section id="proof" className={`${wrap} scroll-mt-16 pt-24 sm:pt-32`}>
        <SectionLabel>Why teams can trust it</SectionLabel>
        <h2 className={`${heading} mt-4 max-w-[18ch]`}>Built from a real promotion.</h2>
        <div className="site-card mt-12 overflow-hidden">
          <figure className="grid md:grid-cols-[1fr_300px]">
            <div className="flex flex-col p-7 sm:p-12">
              <BrandLogo size={34} />
              <blockquote className="site-display mt-10 max-w-[30ch] text-[1.625rem] !leading-[1.25] !tracking-[-0.02em] sm:text-[2.125rem]">
                “I built Evitrace after running a detailed evidence spreadsheet with my manager for
                a Junior to Mid promotion. The process worked. The manual effort did not scale.”
              </blockquote>
              <figcaption className="mt-auto pt-10 text-[15px]">
                <span className="block font-medium">Courage Ugwuanyi</span>
                <span className="mt-0.5 block text-[var(--s-mute)]">Founder, Evitrace</span>
              </figcaption>
            </div>
            <img
              src="/founder.jpg"
              alt="Courage Ugwuanyi, founder of Evitrace"
              loading="lazy"
              className="h-80 w-full border-t border-[var(--s-line)] object-cover object-top grayscale contrast-[1.04] md:h-full md:border-l md:border-t-0"
            />
          </figure>
          <dl className="grid gap-px border-t border-[var(--s-line)] bg-[var(--s-line)] sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_FACTS.map((fact) => (
              <div key={fact.title} className="bg-[var(--s-card)] p-6 sm:p-7">
                <dt className="flex items-center gap-2 text-[15px] font-medium">
                  <fact.icon size={18} aria-hidden className="shrink-0 text-[var(--s-mute)]" />
                  {fact.title}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-[var(--s-body)]">{fact.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section
        id="questions"
        className={`${wrap} grid scroll-mt-16 gap-10 py-24 sm:py-32 lg:grid-cols-[1fr_1.15fr]`}
      >
        <div>
          <SectionLabel>Questions</SectionLabel>
          <h2 className={`${heading} mt-4 max-w-[10ch]`}>Before you start.</h2>
          <Link
            to="/pricing"
            className="mt-7 inline-flex items-center gap-2 text-[15px] font-medium underline decoration-[var(--s-line-strong)] underline-offset-[6px] hover:decoration-[var(--s-ink)]"
          >
            See pricing
            <ArrowRight size={15} />
          </Link>
        </div>
        <Accordion items={QUESTIONS} />
      </section>

      <ClosingCta
        title="Start with this week."
        body="Save one thing you did. It takes a couple of minutes and it is free during the beta."
      />
    </>
  );
};

export const LandingPage = ({ onLogin, onGetStarted, onRequestPaidBeta }: LandingPageProps) => {
  useEffect(() => {
    void import("@/lib/analytics/track").then(({ track }) => {
      void track("landing_view", { path: "/" });
    });
  }, []);

  const actions = useMemo<SiteActions>(
    () => ({ onLogin, onGetStarted, onRequestPilot: onRequestPaidBeta }),
    [onLogin, onGetStarted, onRequestPaidBeta],
  );

  return (
    <SiteShell actions={actions}>
      <LandingContent />
    </SiteShell>
  );
};
