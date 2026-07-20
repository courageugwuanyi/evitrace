import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ClipboardList,
  Clock,
  FileText,
  Lock,
  Menu,
  Users,
  X,
} from "lucide-react";
import {
  LandingDashboardPreview,
  LandingInboxPreview,
  LandingLadderPreview,
  LandingReportPreview,
} from "@/features/marketing/landing-app-preview";
import {
  GoogleBrandIcon,
  MicrosoftBrandIcon,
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

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

function MotionSection({
  children,
  className,
  delay = 0,
  /** Use for above-the-fold content so it is not stuck at opacity 0. */
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion || immediate) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-40px", amount: 0.15 }}
      variants={fadeUp}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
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
      className={`inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-md border bg-white px-5 text-sm font-semibold transition-colors hover:bg-[#F4F5F7] ${className}`}
      style={{ borderColor: C.border, color: C.navy }}
    >
      {children}
    </button>
  );
}

function TrustStrip() {
  const items: Array<{ mark: React.ReactNode; label: string }> = [
    {
      mark: (
        <span className="inline-flex items-center gap-0.5">
          <GoogleBrandIcon size={14} />
          <MicrosoftBrandIcon size={14} />
        </span>
      ),
      label: "Google & Microsoft sign-in",
    },
    {
      mark: <ClipboardList size={16} style={{ color: C.primary }} />,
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
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2.5 text-sm" style={{ color: C.slate }}>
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

function FeatureRow({
  eyebrow,
  title,
  body,
  bullets,
  visual,
  reverse = false,
}: {
  eyebrow: string;
  title: string;
  body: string;
  bullets?: string[];
  visual: React.ReactNode;
  reverse?: boolean;
}) {
  return (
    <div
      className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}
    >
      <MotionSection>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
          {eyebrow}
        </p>
        <h3
          className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
          style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
        >
          {title}
        </h3>
        <p className="mt-3 text-base leading-relaxed" style={{ color: C.slate }}>
          {body}
        </p>
        {bullets ? (
          <ul className="mt-5 space-y-2.5">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm" style={{ color: C.slate }}>
                <Check size={16} className="mt-0.5 shrink-0" style={{ color: C.green }} strokeWidth={2.5} />
                {b}
              </li>
            ))}
          </ul>
        ) : null}
      </MotionSection>
      <MotionSection delay={0.08}>{visual}</MotionSection>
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
          <div className="flex items-center gap-3">
            <BrandMark size={34} />
            <div className="leading-tight">
              <div className="text-[17px] font-bold tracking-tight" style={{ color: C.navy }}>
                Evitrace
              </div>
              <div className="text-[10px] font-medium" style={{ color: C.subtle }}>
                Career evidence for engineering teams
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-8 md:flex">
            {[
              { href: "#why", label: "Why Evitrace" },
              { href: "#product", label: "Product" },
              { href: "#how", label: "How it works" },
            ].map((link) => (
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
              {[
                { href: "#why", label: "Why Evitrace" },
                { href: "#product", label: "Product" },
                { href: "#how", label: "How it works" },
              ].map((link) => (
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
        {/* Hero: one composition, product-forward */}
        <section className="border-b" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:pb-16 lg:pt-16">
            <MotionSection immediate>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                For engineers and their managers
              </p>
              <h1
                className="mt-4 text-[2.15rem] font-semibold leading-[1.12] tracking-tight sm:text-5xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Save the work you already do. Match it to the skills that get you promoted.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: C.slate }}>
                Evitrace turns day-to-day work into promotion-ready proof, so 1:1s and review season
                start from evidence, not memory.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <PrimaryCta onClick={onGetStarted}>
                  Start free
                  <ArrowRight size={16} />
                </PrimaryCta>
                <SecondaryCta onClick={onRequestPaidBeta ?? onLogin}>
                  Request team pilot · $12/user/mo
                </SecondaryCta>
              </div>
              <p className="mt-3 text-xs" style={{ color: C.subtle }}>
                Free during beta. No credit card. Google or Microsoft sign-in.
              </p>
              <div className="mt-8 border-t pt-6" style={{ borderColor: C.border }}>
                <TrustStrip />
              </div>
            </MotionSection>

            <MotionSection immediate className="min-w-0">
              <LandingDashboardPreview variant="hero" />
            </MotionSection>
          </div>
        </section>

        <IntegrationStrip />

        {/* Why */}
        <section id="why" className="py-16 sm:py-20" style={{ background: "#fff" }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-16">
              <MotionSection>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                  The problem
                </p>
                <h2
                  className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
                  style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
                >
                  Good work gets lost before review season.
                </h2>
                <p className="mt-4 text-base leading-relaxed" style={{ color: C.slate }}>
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

        {/* What changes: dense list, not card grid */}
        <section className="border-y py-16 sm:py-20" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                What changes
              </p>
              <h2
                className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Walk into review with proof, not memory.
              </h2>
            </MotionSection>

            <div className="mt-10 grid gap-8 border-t pt-10 md:grid-cols-3" style={{ borderColor: C.border }}>
              {[
                {
                  title: "Export in minutes",
                  body: "Your promotion packet builds during the quarter. When review opens, export a clear report instead of rewriting your year.",
                },
                {
                  title: "See gaps early",
                  body: "See where you stand on the skills for your next job level, with the proof behind each area.",
                },
                {
                  title: "Give managers clear examples",
                  body: "Share verified examples they can cite in review meetings, not vague self-assessments.",
                },
              ].map((item, i) => (
                <MotionSection key={item.title} delay={i * 0.05}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.subtle }}>
                    0{i + 1}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold" style={{ color: C.navy }}>
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: C.slate }}>
                    {item.body}
                  </p>
                </MotionSection>
              ))}
            </div>
          </div>
        </section>

        {/* Product */}
        <section id="product" className="py-16 sm:py-24" style={{ background: "#fff" }}>
          <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 sm:space-y-28">
            <FeatureRow
              eyebrow="Capture"
              title="Save wins before you forget them."
              body="Evitrace helps you notice commits, design docs, incidents, and mentoring moments, then links them to the skills that matter for your next job level."
              bullets={[
                "Keep a running record of what you shipped.",
                "Make quiet helpful work visible.",
                "Weekly check-ins take under 2 minutes.",
              ]}
              visual={<LandingInboxPreview />}
            />
            <FeatureRow
              eyebrow="Match"
              title="Tie daily work to promotion skills."
              body="Import your company’s skills list or start from a clear template. Know gaps before review day, not during it."
              bullets={[
                "Match work to the skills your company uses for promotions.",
                "Track focus areas on your dashboard.",
                "Replace the starter list with your company framework anytime.",
              ]}
              visual={<LandingLadderPreview />}
              reverse
            />
            <FeatureRow
              eyebrow="Share"
              title="Hand managers a clear report."
              body="Export a clean packet with a short summary, skill gains, and verified proof, ready for 1:1s and promotion reviews."
              bullets={[
                "Short summary for busy managers.",
                "PDF tied to promotion criteria.",
                "Useful for both engineers and the people who review them.",
              ]}
              visual={<LandingReportPreview />}
            />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-y py-16 sm:py-20" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.primary }}>
                How it works
              </p>
              <h2
                className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
                style={{ color: C.navy, fontFamily: FONT_DISPLAY }}
              >
                Three steps. No spreadsheet rebuild.
              </h2>
            </MotionSection>

            <ol className="mt-10 space-y-0 divide-y border-t" style={{ borderColor: C.border }}>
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
                <MotionSection key={item.title} delay={i * 0.05} className="grid gap-2 py-6 sm:grid-cols-[88px_1fr] sm:gap-8">
                  <div className="text-sm font-semibold" style={{ color: C.primary }}>
                    Step {i + 1}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold" style={{ color: C.navy }}>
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

        {/* Founder note (no fake testimonials) */}
        <section className="py-16 sm:py-20" style={{ background: "#fff" }}>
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

        {/* Final CTA */}
        <section className="px-4 pb-16 sm:px-6 sm:pb-20">
          <MotionSection className="mx-auto max-w-5xl">
            <div
              className="rounded-lg px-8 py-12 text-center sm:px-14 sm:py-14"
              style={{ background: C.navy }}
            >
              <h2
                className="text-3xl font-semibold tracking-tight text-white sm:text-4xl"
                style={{ fontFamily: FONT_DISPLAY }}
              >
                Ready to keep a running record of your impact?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-white/75">
                Start free. Save work as you go. Walk into review with a clear story your manager can use.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex h-11 min-h-11 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold transition-opacity hover:opacity-95"
                  style={{ color: C.navy }}
                >
                  Start free
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={onRequestPaidBeta ?? onLogin}
                  className="inline-flex h-11 min-h-11 items-center rounded-md border px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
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
              <div className="text-sm font-bold" style={{ color: C.navy }}>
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
