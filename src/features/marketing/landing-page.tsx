import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Clock, FileText, Lock, Menu, Users, X } from "lucide-react";
import {
  LandingDashboardPreview,
  LandingInboxPreview,
} from "@/features/marketing/landing-app-preview";
import {
  ToolBrandMark,
  type ToolBrandName,
} from "@/features/marketing/brand-tool-icons";
import { BrandMark, C } from "@/features/home/shared/ui-kit";

type LandingPageProps = {
  onLogin?: () => void;
  onGetStarted?: () => void;
  onRequestPaidBeta?: () => void;
};

const FONT_BODY = '"IBM Plex Sans", "Segoe UI", sans-serif';
const FONT_DISPLAY = '"Source Serif 4", "Iowan Old Style", Georgia, serif';

const NAV_LINKS = [
  { href: "#why", label: "Why Evitrace" },
  { href: "#product", label: "Product" },
  { href: "#pricing", label: "Pricing" },
  { href: "#how", label: "How it works" },
] as const;

const BEFORE_AFTER_ROWS = [
  {
    moment: "Self-review",
    before: "Blank draft at 11:40 pm. “This half I… shipped things…”",
    beforeShort: "Blank draft at 11:40 pm.",
    after: "Packet ready. 72% toward Senior, with mapped wins.",
    afterShort: "Packet ready. 72% toward Senior.",
  },
  {
    moment: "Finding proof",
    before: "Digging through PRs, Slack, Confluence, and old 1:1 notes.",
    beforeShort: "Digging through PRs, Slack, and old notes.",
    after: "Wins already saved and linked to the skills that matter.",
    afterShort: "Wins already saved and mapped to skills.",
  },
  {
    moment: "Quiet work",
    before: "Mentoring and incidents fade because they were never logged.",
    beforeShort: "Mentoring and incidents get missed.",
    after: "Helpful work shows up as clear examples you can share.",
    afterShort: "Helpful work shows up as shareable examples.",
  },
  {
    moment: "Manager 1:1",
    before: "A vague write-up rebuilt from memory.",
    beforeShort: "A vague write-up from memory.",
    after: "A clear packet they can cite in review meetings.",
    afterShort: "A clear packet they can cite in review.",
  },
] as const;


const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

function MotionSection({
  children,
  className,
  delay = 0,
  immediate = false,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  style?: React.CSSProperties;
}) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion || immediate) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-40px", amount: 0.15 }}
      variants={fadeUp}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

function PrimaryCta({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold text-white transition-colors ${className}`}
      style={{ background: C.primary }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = C.primaryHover;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = C.primary;
      }}
    >
      {children}
    </button>
  );
}

function SecondaryCta({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-md border bg-transparent px-5 text-sm font-semibold transition-colors hover:bg-[#F4F5F7] ${className}`}
      style={{ borderColor: C.borderStrong, color: C.navy }}
    >
      {children}
    </button>
  );
}

function TrustStrip() {
  const items: Array<{ mark: React.ReactNode; label: string }> = [
    {
      mark: <FileText size={16} style={{ color: C.primary }} />,
      label: "Your company’s skills list",
    },
    {
      mark: <Users size={16} style={{ color: C.primary }} />,
      label: "Manager review in 1:1s",
    },
    {
      mark: <Lock size={16} style={{ color: C.primary }} />,
      label: "Workspace-scoped data",
    },
  ];
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {items.map((item) => (
        <li
          key={item.label}
          className="flex min-w-0 items-center gap-2.5 text-sm leading-snug"
          style={{ color: C.slate }}
        >
          <span className="inline-flex shrink-0 items-center justify-center">{item.mark}</span>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

function IntegrationStrip() {
  const tools: ToolBrandName[] = ["GitHub", "Confluence", "Slack", "Jira", "GitLab"];

  return (
    <div className="border-y py-7" style={{ borderColor: C.border, background: "#fff" }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p
          className="mb-5 text-center text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: C.subtle }}
        >
          Works with tools your team already uses
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {tools.map((name) => (
            <div key={name} className="flex items-center gap-2.5">
              <ToolBrandMark name={name} size={20} />
              <span className="text-sm font-medium" style={{ color: C.navy }}>
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingPage({ onLogin, onGetStarted, onRequestPaidBeta }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    void import("@/lib/analytics/track").then(({ track }) => {
      void track("landing_view", { path: "/" });
    });
  }, []);

  useEffect(() => {
    const id = "evitrace-landing-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap";
    document.head.appendChild(link);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: "#fff", color: C.navy, fontFamily: FONT_BODY }}>
      <header
        className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur-sm"
        style={{ borderColor: C.border }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <BrandMark size={32} />
            <div className="min-w-0 leading-tight">
              <div
                className="text-[17px] font-bold tracking-tight"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Evitrace
              </div>
              <div className="hidden text-[10px] font-medium sm:block" style={{ color: C.subtle }}>
                Career evidence for engineering teams
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium transition-colors hover:text-[#0052CC]"
                style={{ color: C.slate }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex h-11 min-h-11 items-center rounded-md px-4 text-sm font-semibold transition-colors hover:bg-[#F4F5F7]"
              style={{ color: C.slate }}
            >
              Log in
            </button>
            <PrimaryCta onClick={onGetStarted}>
              Start free
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </PrimaryCta>
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md md:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t px-4 py-4 md:hidden" style={{ borderColor: C.border, background: C.card }}>
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} className="text-sm font-medium" style={{ color: C.slate }}>
                  {link.label}
                </a>
              ))}
              <button type="button" onClick={onLogin} className="text-left text-sm font-medium" style={{ color: C.slate }}>
                Log in
              </button>
              <PrimaryCta onClick={onGetStarted} className="w-full">
                Start free
              </PrimaryCta>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        {/* Variant A: split poster */}
        <section
          className="relative border-b overflow-hidden"
          style={{
            borderColor: C.border,
            background: "linear-gradient(165deg, #EEF2F7 0%, #FAFBFC 42%, #E8EEF6 100%)",
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage: "radial-gradient(rgba(23,43,77,0.04) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
            aria-hidden
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-8 sm:gap-10 sm:px-6 sm:pb-14 sm:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12 lg:pb-16 lg:pt-14">
            <MotionSection immediate>
              <p
                className="text-[2.25rem] font-bold leading-none tracking-tight sm:text-5xl lg:text-6xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Evitrace
              </p>
              <h1
                className="mt-4 max-w-[22ch] text-[1.35rem] font-semibold leading-snug tracking-tight sm:mt-5 sm:max-w-[20ch] sm:text-[1.75rem] sm:leading-tight"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Save the work you already do. Match it to the skills that get you promoted.
              </h1>
              <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed sm:mt-4 sm:text-base" style={{ color: C.slate }}>
                Evitrace turns day-to-day work into promotion-ready proof, so 1:1s and review season
                start from evidence, not memory.
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3">
                <PrimaryCta onClick={onGetStarted} className="w-full sm:w-auto">
                  Start free
                  <ArrowRight size={16} />
                </PrimaryCta>
                <SecondaryCta onClick={onRequestPaidBeta} className="w-full sm:w-auto">
                  Request team pilot
                </SecondaryCta>
              </div>
              <p className="mt-3 text-xs leading-relaxed" style={{ color: C.subtle }}>
                Free during beta. Team pilot from $12/user/mo. No credit card to start.
              </p>
              <div className="mt-7 border-t pt-5 sm:mt-8 sm:pt-6" style={{ borderColor: C.border }}>
                <TrustStrip />
              </div>
            </MotionSection>

            <MotionSection immediate className="min-w-0 -mx-1 sm:mx-0">
              <LandingDashboardPreview variant="hero" />
            </MotionSection>
          </div>
        </section>

        <IntegrationStrip />

        <section id="why" className="py-14 sm:py-20" style={{ background: "#fff" }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-16">
              <MotionSection>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                  The problem
                </p>
                <h2
                  className="mt-3 text-[1.65rem] font-semibold tracking-tight sm:text-4xl"
                  style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
                >
                  Good work gets lost before review season.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed sm:mt-4 sm:text-base" style={{ color: C.slate }}>
                  Wins live in tickets, pull requests, docs, and chats. By the time reviews open, the
                  story is hard to rebuild, and managers lack clear examples to support promotions.
                </p>
              </MotionSection>

              <div className="space-y-0 divide-y" style={{ borderColor: C.border }}>
                {[
                  {
                    title: "You forget what you did",
                    body: "Months later, wins are hard to recall. Hours go into digging through tools just to explain the year.",
                    icon: FileText,
                  },
                  {
                    title: "Helpful work stays invisible",
                    body: "Mentoring, incidents, and unblocking teammates rarely look like a big launch, so they get missed.",
                    icon: Users,
                  },
                  {
                    title: "Managers remember recent work",
                    body: "Without a running record, earlier impact fades before review meetings.",
                    icon: Clock,
                  },
                ].map((item, i) => (
                  <MotionSection key={item.title} delay={i * 0.05} className="flex gap-4 py-5 first:pt-0 last:pb-0">
                    <item.icon size={20} className="mt-0.5 shrink-0" style={{ color: C.primary }} />
                    <div>
                      <h3 className="text-base font-semibold" style={{ color: C.navy }}>
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed" style={{ color: C.slate }}>
                        {item.body}
                      </p>
                    </div>
                  </MotionSection>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Before → After comparison table */}
        <section className="border-y py-14 sm:py-20" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                What changes
              </p>
              <h2
                className="mt-3 text-[1.65rem] font-semibold tracking-tight sm:text-4xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Walk into review with proof, not memory.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed sm:text-base" style={{ color: C.slate }}>
                Same review season. Two different Sundays.
              </p>
            </MotionSection>

            <MotionSection className="mt-8 sm:mt-10">
              <div
                className="overflow-hidden rounded-lg border bg-white shadow-[0_16px_40px_-28px_rgba(9,30,66,0.28)]"
                style={{ borderColor: C.border }}
              >
                {/* Desktop / tablet table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <caption className="sr-only">
                      Comparison of review season with and without Evitrace
                    </caption>
                    <thead>
                      <tr style={{ background: "#F4F5F7" }}>
                        <th
                          scope="col"
                          className="w-[22%] px-5 py-4 text-[11px] font-bold uppercase tracking-[0.08em]"
                          style={{ color: C.subtle, borderBottom: `1px solid ${C.border}` }}
                        >
                          Moment
                        </th>
                        <th
                          scope="col"
                          className="w-[39%] px-5 py-4 text-[11px] font-bold uppercase tracking-[0.08em]"
                          style={{ color: C.subtle, borderBottom: `1px solid ${C.border}` }}
                        >
                          Before
                        </th>
                        <th
                          scope="col"
                          className="w-[39%] px-5 py-4 text-[11px] font-bold uppercase tracking-[0.08em]"
                          style={{
                            color: C.primary,
                            background: "#F7FAFF",
                            borderBottom: `1px solid ${C.border}`,
                          }}
                        >
                          With Evitrace
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {BEFORE_AFTER_ROWS.map((row, i, arr) => (
                        <tr key={row.moment}>
                          <th
                            scope="row"
                            className="align-top px-5 py-4 text-sm font-semibold"
                            style={{
                              color: C.navy,
                              borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : undefined,
                              background: "#FAFBFC",
                            }}
                          >
                            {row.moment}
                          </th>
                          <td
                            className="align-top px-5 py-4 text-sm leading-relaxed"
                            style={{
                              color: C.slate,
                              borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : undefined,
                            }}
                          >
                            {row.before}
                          </td>
                          <td
                            className="align-top px-5 py-4 text-sm font-medium leading-relaxed"
                            style={{
                              color: C.navy,
                              background: "#F7FAFF",
                              borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : undefined,
                            }}
                          >
                            <span className="inline-flex items-start gap-2">
                              <Check
                                size={15}
                                className="mt-0.5 shrink-0"
                                style={{ color: C.green }}
                                strokeWidth={2.5}
                              />
                              <span>{row.after}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile stacked table rows */}
                <div className="sm:hidden">
                  <div
                    className="grid grid-cols-2 border-b"
                    style={{ borderColor: C.border, background: "#F4F5F7" }}
                  >
                    <div
                      className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.08em]"
                      style={{ color: C.subtle }}
                    >
                      Before
                    </div>
                    <div
                      className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.08em]"
                      style={{ color: C.primary, background: "#F7FAFF" }}
                    >
                      With Evitrace
                    </div>
                  </div>
                  {BEFORE_AFTER_ROWS.map((row, i, arr) => (
                    <div
                      key={row.moment}
                      style={{
                        borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : undefined,
                      }}
                    >
                      <div
                        className="px-4 py-2 text-[11px] font-bold uppercase tracking-[0.06em]"
                        style={{ color: C.subtle, background: "#FAFBFC", borderBottom: `1px solid ${C.border}` }}
                      >
                        {row.moment}
                      </div>
                      <div className="grid grid-cols-2">
                        <div
                          className="px-4 py-3 text-[13px] leading-snug"
                          style={{ color: C.slate }}
                        >
                          {row.beforeShort}
                        </div>
                        <div
                          className="px-4 py-3 text-[13px] font-medium leading-snug"
                          style={{ color: C.navy, background: "#F7FAFF" }}
                        >
                          {row.afterShort}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </MotionSection>
          </div>
        </section>

        {/* One product walkthrough */}
        <section id="product" className="py-14 sm:py-24" style={{ background: "#fff" }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid min-w-0 items-start gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
              <MotionSection className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                  Capture
                </p>
                <h2
                  className="mt-3 text-[1.65rem] font-semibold tracking-tight break-words sm:text-4xl"
                  style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
                >
                  Save wins before you forget them.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed sm:mt-4 sm:text-base" style={{ color: C.slate }}>
                  Log commits, design docs, incidents, and mentoring moments each week. Match them to
                  the skills for your next job level, then share a clear readiness story with your
                  manager.
                </p>
                <ul className="mt-5 space-y-2.5">
                  {[
                    "Keep a running record of what you shipped.",
                    "Make quiet helpful work visible.",
                    "Weekly check-ins take under 2 minutes.",
                  ].map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm" style={{ color: C.slate }}>
                      <Check size={16} className="mt-0.5 shrink-0" style={{ color: C.green }} strokeWidth={2.5} />
                      <span className="min-w-0">{b}</span>
                    </li>
                  ))}
                </ul>
              </MotionSection>
              <MotionSection delay={0.08} className="min-w-0 w-full">
                <LandingInboxPreview />
              </MotionSection>
            </div>
          </div>
        </section>

        <section id="how" className="border-y py-14 sm:py-20" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                How it works
              </p>
              <h2
                className="mt-3 text-[1.65rem] font-semibold tracking-tight sm:text-4xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                From weekly wins to a clear review.
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed sm:text-base" style={{ color: C.slate }}>
                A simple rhythm you keep through the quarter, so review season is export, not archaeology.
              </p>
            </MotionSection>

            <ol className="mt-8 space-y-0 divide-y border-t sm:mt-10" style={{ borderColor: C.border }}>
              {[
                {
                  title: "Pick your skills list",
                  body: "Import your company’s list, or start from a starter set for your next job level.",
                },
                {
                  title: "Save wins each week",
                  body: "Reply to a short reminder. Log commits, design docs, and peer feedback in under 2 minutes.",
                },
                {
                  title: "Review with your manager",
                  body: "In regular check-ins, confirm whether each piece of proof fits the skill you tagged. Then export when review season opens.",
                },
              ].map((item, i) => (
                <MotionSection key={item.title} delay={i * 0.05} className="grid gap-1.5 py-5 sm:grid-cols-[88px_1fr] sm:gap-8 sm:py-6">
                  <div className="text-sm font-semibold" style={{ color: C.primary }}>
                    Step {i + 1}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold sm:text-lg" style={{ color: C.navy }}>
                      {item.title}
                    </h3>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed" style={{ color: C.slate }}>
                      {item.body}
                    </p>
                  </div>
                </MotionSection>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-14 sm:py-20" style={{ background: "#fff" }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                Pricing
              </p>
              <h2
                className="mt-3 text-[1.65rem] font-semibold tracking-tight sm:text-4xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Free to start. Team pilot when you are ready.
              </h2>
            </MotionSection>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <MotionSection
                className="rounded-lg border p-6 sm:p-8"
                style={{ borderColor: C.border, background: C.bg }}
              >
                <h3 className="text-lg font-semibold" style={{ color: C.navy }}>
                  Free beta
                </h3>
                <p className="mt-1 text-3xl font-bold tracking-tight" style={{ color: C.navy, fontFamily: FONT_DISPLAY }}>
                  $0
                </p>
                <p className="mt-2 text-sm" style={{ color: C.slate }}>
                  For individual engineers. No credit card.
                </p>
                <ul className="mt-5 space-y-2 text-sm" style={{ color: C.slate }}>
                  {["Save wins and match skills", "Manager confirm in 1:1s", "Export a clear report"].map((line) => (
                    <li key={line} className="flex gap-2">
                      <Check size={16} className="mt-0.5 shrink-0" style={{ color: C.green }} strokeWidth={2.5} />
                      {line}
                    </li>
                  ))}
                </ul>
                <PrimaryCta onClick={onGetStarted} className="mt-6 w-full sm:w-auto">
                  Start free
                </PrimaryCta>
              </MotionSection>

              <MotionSection
                delay={0.06}
                className="rounded-lg border p-6 sm:p-8"
                style={{ borderColor: C.primary, background: "#F7FAFF" }}
              >
                <h3 className="text-lg font-semibold" style={{ color: C.navy }}>
                  Team pilot
                </h3>
                <p className="mt-1 text-3xl font-bold tracking-tight" style={{ color: C.navy, fontFamily: FONT_DISPLAY }}>
                  $12<span className="text-base font-semibold" style={{ color: C.slate }}>/user/mo</span>
                </p>
                <p className="mt-2 text-sm" style={{ color: C.slate }}>
                  Provisional for 3 months. Interest only; not charged today.
                </p>
                <ul className="mt-5 space-y-2 text-sm" style={{ color: C.slate }}>
                  {[
                    "Everything in Free beta",
                    "Extension + founder async onboarding",
                    "Shared readiness across a team",
                  ].map((line) => (
                    <li key={line} className="flex gap-2">
                      <Check size={16} className="mt-0.5 shrink-0" style={{ color: C.green }} strokeWidth={2.5} />
                      {line}
                    </li>
                  ))}
                </ul>
                <SecondaryCta onClick={onRequestPaidBeta} className="mt-6 w-full bg-white sm:w-auto">
                  Request team pilot
                </SecondaryCta>
              </MotionSection>
            </div>
          </div>
        </section>

        <section className="border-t py-16 sm:py-20" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <MotionSection>
              <div className="border-l-2 pl-6 sm:pl-8" style={{ borderColor: C.primary }}>
                <p className="text-lg leading-relaxed sm:text-xl" style={{ color: C.navy, fontFamily: FONT_DISPLAY }}>
                  “I built Evitrace after running a detailed evidence spreadsheet with my manager for a
                  Junior to Mid promotion. The process worked. The manual effort did not scale. Evitrace
                  is the same idea with less fatigue: save work, match skills, review together.”
                </p>
                <p className="mt-4 text-sm font-semibold" style={{ color: C.slate }}>
                  Founder, Evitrace
                </p>
              </div>
            </MotionSection>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 sm:pb-20" style={{ background: C.bg }}>
          <MotionSection className="mx-auto max-w-5xl">
            <div
              className="rounded-lg px-8 py-12 text-center sm:px-14 sm:py-14"
              style={{ background: C.navy }}
            >
              <h2
                className="text-[1.65rem] font-semibold tracking-tight text-white sm:text-4xl"
                style={{ fontFamily: FONT_DISPLAY }}
              >
                Ready to keep a running record of your impact?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] text-white/75 sm:text-base">
                Start free. Save work as you go. Walk into review with a clear story your manager can use.
              </p>
              <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex h-11 min-h-11 w-full items-center justify-center gap-2 rounded-md bg-white px-6 text-sm font-semibold transition-opacity hover:opacity-95 sm:w-auto"
                  style={{ color: C.navy }}
                >
                  Start free
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={onRequestPaidBeta}
                  className="inline-flex h-11 min-h-11 w-full items-center justify-center rounded-md border px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
                  style={{ borderColor: "rgba(255,255,255,0.28)" }}
                >
                  Request team pilot
                </button>
              </div>
              <p className="mt-5 text-sm text-white/55">Free during beta. No credit card required.</p>
            </div>
          </MotionSection>
        </section>
      </main>

      <footer className="border-t py-10" style={{ borderColor: C.border, background: "#fff" }}>
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark size={28} />
            <div>
              <div className="text-sm font-bold" style={{ color: C.navy, fontFamily: FONT_DISPLAY }}>
                Evitrace
              </div>
              <div className="text-xs" style={{ color: C.subtle }}>
                Career evidence for engineering teams
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm" style={{ color: C.slate }}>
            <a href="#product" className="hover:text-[#0052CC]">
              Product
            </a>
            <a href="#pricing" className="hover:text-[#0052CC]">
              Pricing
            </a>
            <a href="#how" className="hover:text-[#0052CC]">
              How it works
            </a>
            <button type="button" onClick={onLogin} className="hover:text-[#0052CC]">
              Log in
            </button>
          </div>
          <div className="text-xs" style={{ color: C.subtle }}>
            © {new Date().getFullYear()} Evitrace
          </div>
        </div>
      </footer>
    </div>
  );
}
