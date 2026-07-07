import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  FileDown,
  FileText,
  Github,
  GitPullRequest,
  Layers,
  Map,
  Menu,
  MessageSquare,
  Quote,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  glass,
  LandingDashboardPreview,
  LandingInboxPreview,
  LandingLadderPreview,
  LandingReportPreview,
} from "@/features/marketing/landing-app-preview";
import { BrandMark, C } from "@/features/home/shared/ui-kit";

type LandingPageProps = {
  onLogin?: () => void;
  onGetStarted?: () => void;
};

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0 },
};

function MotionSection({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : "hidden"}
      whileInView={reduceMotion ? undefined : "visible"}
      viewport={{ once: true, margin: "-80px" }}
      variants={fadeUp}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ${glass.inset}`}
      style={{ color: C.primary }}
    >
      <Sparkles size={12} />
      {children}
    </span>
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
      className={`group inline-flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl hover:-translate-y-0.5 ${className}`}
      style={{
        background: `linear-gradient(135deg, ${C.primary} 0%, ${C.primaryHover} 100%)`,
        boxShadow: "0 8px 24px rgba(0, 82, 204, 0.28)",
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
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-all hover:shadow-md ${glass.card} ${className}`}
      style={{ color: C.navy }}
    >
      {children}
    </button>
  );
}

function IntegrationStrip() {
  const tools = [
    { name: "GitHub", icon: Github },
    { name: "Confluence", icon: BookOpen },
    { name: "Slack", icon: MessageSquare },
    { name: "Jira", icon: Layers },
    { name: "GitLab", icon: GitPullRequest },
  ];

  return (
    <div className={`border-y py-8 ${glass.inset}`} style={{ borderColor: C.border }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest" style={{ color: C.subtle }}>
          Connects to the tools you already use
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {tools.map((tool) => (
            <div key={tool.name} className="flex items-center gap-2 opacity-60 grayscale transition-all hover:opacity-100 hover:grayscale-0">
              <tool.icon size={20} style={{ color: C.slate }} />
              <span className="text-sm font-semibold" style={{ color: C.navy }}>
                {tool.name}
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
    <div className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}>
      <MotionSection>
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: C.primary }}>
          {eyebrow}
        </p>
        <h3 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: C.navy }}>
          {title}
        </h3>
        <p className="mt-4 text-base leading-relaxed sm:text-lg" style={{ color: C.slate }}>
          {body}
        </p>
        {bullets && (
          <ul className="mt-6 space-y-3">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm" style={{ color: C.slate }}>
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  style={{ background: C.greenSoft, color: C.green }}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        )}
      </MotionSection>
      <MotionSection delay={0.1}>{visual}</MotionSection>
    </div>
  );
}

export function LandingPage({ onLogin, onGetStarted }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className="min-h-screen overflow-x-hidden"
      style={{ background: C.bg, color: C.navy, fontFamily: "Inter, system-ui, sans-serif" }}
    >
      {/* Navbar */}
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-xl"
        style={{ borderColor: "rgba(223, 225, 230, 0.8)", background: "rgba(255, 255, 255, 0.85)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark size={36} />
            <div className="leading-tight">
              <div className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
                Evitrace
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: C.subtle }}>
                Performance Intelligence
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-8 md:flex">
            {[
              { href: "#pain", label: "Why Evitrace" },
              { href: "#features", label: "Features" },
              { href: "#product", label: "How it works" },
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
              className="rounded-lg px-4 py-2 text-sm font-semibold transition-colors hover:bg-[#F4F5F7]"
              style={{ color: C.slate }}
            >
              Log in
            </button>
            <PrimaryCta onClick={onGetStarted}>
              Start Tracing Free
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </PrimaryCta>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 md:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t px-4 py-4 md:hidden" style={{ borderColor: C.border, background: C.card }}>
            <div className="flex flex-col gap-4">
              {[
                { href: "#pain", label: "Why Evitrace" },
                { href: "#features", label: "Features" },
                { href: "#product", label: "How it works" },
              ].map((link) => (
                <a key={link.href} href={link.href} className="text-sm font-medium" style={{ color: C.slate }}>
                  {link.label}
                </a>
              ))}
              <button type="button" onClick={onLogin} className="text-left text-sm font-medium" style={{ color: C.slate }}>
                Log in
              </button>
              <PrimaryCta onClick={onGetStarted} className="w-full">
                Start Tracing Free
              </PrimaryCta>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `
                radial-gradient(ellipse 80% 60% at 50% -10%, rgba(0, 82, 204, 0.12) 0%, transparent 60%),
                radial-gradient(ellipse 50% 40% at 90% 20%, rgba(101, 84, 192, 0.08) 0%, transparent 50%),
                radial-gradient(ellipse 40% 30% at 10% 60%, rgba(54, 179, 126, 0.06) 0%, transparent 50%)
              `,
            }}
          />
          <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-24">
            <MotionSection className="mx-auto max-w-4xl text-center">
              <Eyebrow>Career intelligence for engineers</Eyebrow>
              <h1
                className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
                style={{ color: C.navy }}
              >
                Stop leaving your promotion{" "}
                <span
                  style={{
                    background: `linear-gradient(135deg, ${C.primary} 0%, #6554C0 100%)`,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  to chance.
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed sm:text-xl" style={{ color: C.slate }}>
                The automated brag document for ambitious software engineers. Map commits, PRs, and glue work
                to your competency matrix - and build an undeniable case for your next raise.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <PrimaryCta onClick={onGetStarted}>
                  Start Tracing Free
                  <ArrowRight size={16} />
                </PrimaryCta>
                <SecondaryCta onClick={onLogin}>Log in to your workspace</SecondaryCta>
              </div>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm" style={{ color: C.subtle }}>
                {[
                  "Free during beta",
                  "No credit card",
                  "Setup in 2 minutes",
                ].map((item) => (
                  <span key={item} className="flex items-center gap-2">
                    <Check size={14} style={{ color: C.green }} />
                    {item}
                  </span>
                ))}
              </div>
            </MotionSection>

            <MotionSection delay={0.15} className="relative mx-auto mt-16 max-w-6xl">
              <LandingDashboardPreview variant="hero" />
            </MotionSection>
          </div>
        </section>

        <IntegrationStrip />

        {/* Stats bar */}
        <section style={{ background: C.bg }}>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-12 sm:px-6 md:grid-cols-4">
            {[
              { value: "15 min", label: "To export your promotion packet" },
              { value: "5+", label: "Evidence items in your first quarter" },
              { value: "3 wks", label: "Typical logging streak" },
              { value: "2 min", label: "Weekly logging time" },
            ].map((stat, i) => (
              <MotionSection key={stat.label} delay={i * 0.05} className="text-center md:text-left">
                <p className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: C.navy }}>
                  {stat.value}
                </p>
                <p className="mt-1 text-sm leading-snug" style={{ color: C.subtle }}>
                  {stat.label}
                </p>
              </MotionSection>
            ))}
          </div>
        </section>

        {/* Pain - Before */}
        <section id="pain" className="border-y py-20 sm:py-28" style={{ borderColor: C.border, background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-16 lg:items-start">
              <MotionSection className="lg:sticky lg:top-24">
                <p
                  className="text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: C.red }}
                >
                  Why developers hate performance review season
                </p>
                <h2
                  className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
                  style={{ color: C.navy }}
                >
                  Still dreading the mid-year self-review?
                </h2>
                <p className="mt-4 text-base leading-relaxed" style={{ color: C.slate }}>
                  You ship constantly. When review season hits, the evidence is scattered - and the
                  narrative is gone.
                </p>
                <div
                  className={`mt-8 hidden lg:block rounded-xl px-5 py-4 ${glass.card}`}
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255,235,230,0.5) 0%, rgba(255,255,255,0.8) 100%)",
                  }}
                >
                  <p className="text-sm leading-relaxed" style={{ color: C.navy }}>
                    &ldquo;Good work speaks for itself&rdquo; is a myth.{" "}
                    <span className="font-semibold">Visibility matters as much as code quality.</span>
                  </p>
                </div>
              </MotionSection>

              <div className="space-y-4">
                {[
                  {
                    num: "01",
                    title: "Blank Page Syndrome",
                    body: "You can't remember what you built 6 months ago. Hours lost digging through Jira tickets and GitHub PRs just to justify your existence.",
                    icon: FileText,
                    accent: "#FF5630",
                  },
                  {
                    num: "02",
                    title: "The Glue Work Trap",
                    body: "Mentoring, fixing flaky tests, unblocking peers - none of it counts as a \"feature launch,\" so management never sees it.",
                    icon: Users,
                    accent: C.red,
                  },
                  {
                    num: "03",
                    title: "Recency Bias",
                    body: "Your manager only remembers the last 3 weeks. Ship nothing big before calibration, and Q1's work vanishes.",
                    icon: Clock,
                    accent: "#FF8B00",
                  },
                ].map((pain, i) => (
                  <MotionSection key={pain.title} delay={i * 0.06}>
                    <div
                      className={`group flex gap-5 p-5 sm:p-6 ${glass.cardHover}`}
                      style={{ background: "rgba(255,255,255,0.85)" }}
                    >
                      <div className="flex shrink-0 flex-col items-center gap-3">
                        <span
                          className="text-[10px] font-bold tabular-nums tracking-widest"
                          style={{ color: C.subtle }}
                        >
                          {pain.num}
                        </span>
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                          style={{
                            background: `${pain.accent}14`,
                            color: pain.accent,
                            boxShadow: `inset 0 0 0 1px ${pain.accent}22`,
                          }}
                        >
                          <pain.icon size={20} strokeWidth={2} />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <h3 className="text-base font-bold sm:text-lg" style={{ color: C.navy }}>
                          {pain.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed" style={{ color: C.slate }}>
                          {pain.body}
                        </p>
                      </div>
                    </div>
                  </MotionSection>
                ))}

                <MotionSection delay={0.2} className="lg:hidden">
                  <div
                    className={`rounded-xl px-5 py-4 ${glass.card}`}
                    style={{
                      background:
                        "linear-gradient(135deg, rgba(255,235,230,0.5) 0%, rgba(255,255,255,0.8) 100%)",
                    }}
                  >
                    <p className="text-sm leading-relaxed" style={{ color: C.navy }}>
                      &ldquo;Good work speaks for itself&rdquo; is a myth.{" "}
                      <span className="font-semibold">Visibility matters as much as code quality.</span>
                    </p>
                  </div>
                </MotionSection>
              </div>
            </div>
          </div>
        </section>

        {/* After - Outcomes */}
        <section id="after" className="py-20 sm:py-28" style={{ background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="mx-auto mb-16 max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: C.green }}>
                What changes
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl" style={{ color: C.navy }}>
                Walk into calibration with proof - not promises.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: C.slate }}>
                Evitrace keeps your impact documented, mapped to your ladder, and manager-ready - so review
                season is never a scramble to remember what you shipped.
              </p>
            </MotionSection>

            <div className="grid gap-6 lg:grid-cols-3">
              {[
                {
                  icon: Clock,
                  title: "Export in minutes, not weekends",
                  body: "Your promotion packet builds itself throughout the quarter. When review opens, export a polished dossier in fifteen minutes - not a panic-filled writing sprint.",
                  gradient: `linear-gradient(135deg, ${C.greenSoft} 0%, #fff 100%)`,
                },
                {
                  icon: Target,
                  title: "Know your gaps before calibration",
                  body: "See exactly where you stand on your competency ladder - strengths, gaps, and the verified evidence behind each score.",
                  gradient: `linear-gradient(135deg, ${C.primarySoft} 0%, #fff 100%)`,
                },
                {
                  icon: TrendingUp,
                  title: "Give your manager ammunition",
                  body: "Hand them verified data they can cite in calibration - not vague self-assessments competing for airtime in a crowded room.",
                  gradient: "linear-gradient(135deg, #E6FCFF 0%, #fff 100%)",
                },
              ].map((item, i) => (
                <MotionSection key={item.title} delay={i * 0.08}>
                  <div
                    className={`h-full p-8 ${glass.cardHover}`}
                    style={{ background: item.gradient }}
                  >
                    <div
                      className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl"
                      style={{ background: C.card, color: C.primary, boxShadow: "0 4px 12px rgba(9,30,66,0.08)" }}
                    >
                      <item.icon size={22} />
                    </div>
                    <h3 className="text-xl font-bold" style={{ color: C.navy }}>
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: C.slate }}>
                      {item.body}
                    </p>
                  </div>
                </MotionSection>
              ))}
            </div>

            <MotionSection delay={0.15} className="mt-16 text-center">
              <p className="mx-auto max-w-2xl text-xl font-semibold sm:text-2xl" style={{ color: C.navy }}>
                Treat your career with the same rigor you bring to production systems.
              </p>
            </MotionSection>
          </div>
        </section>

        {/* Feature rows - Glean / Atlassian style */}
        <section id="features" className={`border-y py-20 sm:py-28 ${glass.inset}`} style={{ borderColor: C.border }}>
          <div className="mx-auto max-w-7xl space-y-24 px-4 sm:px-6 sm:space-y-32">
            <FeatureRow
              eyebrow="Continuous evidence"
              title="Capture every win before you forget it."
              body="Evitrace surfaces commits, RFCs, incidents, and mentoring moments - then maps them to your competency matrix automatically."
              bullets={[
                "Never forget what you shipped this year.",
                'Turn invisible "glue work" into measurable impact.',
                "Weekly pings take under 2 minutes.",
              ]}
              visual={<LandingInboxPreview />}
            />
            <FeatureRow
              eyebrow="Career ladder mapping"
              title="See exactly what stands between you and the next level."
              body="Import your company's competency matrix or use our tech-tier templates. Know your gaps before calibration - not during it."
              bullets={[
                "Map daily tasks to your exact career ladder.",
                "Track evidence streaks and focus areas on your dashboard.",
                "Focus on the competencies that actually matter.",
              ]}
              visual={<LandingLadderPreview />}
              reverse
            />
            <FeatureRow
              eyebrow="Manager-ready exports"
              title="Walk into calibration with a dossier, not a panic."
              body="Generate beautifully formatted promotion packets with executive summaries, competency gains, and verified evidence - in one click."
              bullets={[
                "Auto-generated executive summary.",
                "PDF mapped to promotion criteria.",
                "15-minute export, not 15-hour scramble.",
              ]}
              visual={<LandingReportPreview />}
            />
          </div>
        </section>

        {/* How it works */}
        <section id="product" className="py-20 sm:py-28" style={{ background: C.bg }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="mx-auto mb-16 max-w-3xl text-center">
              <Eyebrow>How it works</Eyebrow>
              <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl" style={{ color: C.navy }}>
                Meet Evitrace.
              </h2>
              <p className="mt-4 text-lg" style={{ color: C.slate }}>
                The continuous evidence tracker built for engineers, not HR.
              </p>
            </MotionSection>

            <div className="relative grid gap-8 md:grid-cols-3">
              <div
                className="pointer-events-none absolute top-12 hidden h-0.5 md:block"
                style={{
                  left: "16.67%",
                  right: "16.67%",
                  background: `linear-gradient(90deg, ${C.primary}, ${C.primaryHover})`,
                  opacity: 0.2,
                }}
              />
              {[
                { step: "01", icon: Map, title: "Map Your Ladder", body: "Import your company's competency matrix or use our standard tech-tier templates." },
                { step: "02", icon: Zap, title: "Log Weekly", body: "Reply to our frictionless weekly ping. Track commits, design docs, and peer feedback in under 2 minutes." },
                { step: "03", icon: FileDown, title: "Export Your Proof", body: "Generate a beautifully formatted, manager-ready PDF mapped perfectly to promotion criteria." },
              ].map((item, i) => (
                <MotionSection key={item.title} delay={i * 0.1}>
                  <div className={`relative h-full p-8 text-center ${glass.cardHover}`}>
                    <div
                      className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-white"
                      style={{ background: `linear-gradient(135deg, ${C.primary}, #6554C0)` }}
                    >
                      {item.step}
                    </div>
                    <div
                      className="mx-auto mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ background: C.primarySoft, color: C.primary }}
                    >
                      <item.icon size={20} />
                    </div>
                    <h3 className="text-lg font-bold" style={{ color: C.navy }}>
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: C.slate }}>
                      {item.body}
                    </p>
                  </div>
                </MotionSection>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className={`border-y py-20 sm:py-28 ${glass.inset}`} style={{ borderColor: C.border }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <MotionSection className="mx-auto mb-16 max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: C.primary }}>
                What engineers say
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl" style={{ color: C.navy }}>
                Built for people who ship, not people who self-promote.
              </h2>
            </MotionSection>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  quote: "I used to spend an entire weekend reconstructing my year from GitHub. Now I export in 15 minutes.",
                  name: "Senior Engineer",
                  company: "Series B fintech",
                },
                {
                  quote: "My manager finally had the data to advocate for me in calibration. The competency mapping made the case undeniable.",
                  name: "Staff-track IC",
                  company: "Enterprise SaaS",
                },
                {
                  quote: "Glue work finally shows up. Mentoring, incident response, code reviews - all mapped to our ladder.",
                  name: "Engineering Lead",
                  company: "Growth-stage startup",
                },
              ].map((t, i) => (
                <MotionSection key={t.name} delay={i * 0.08}>
                  <div className={`flex h-full flex-col p-7 ${glass.card}`}>
                    <Quote size={20} style={{ color: C.primary }} className="mb-4 opacity-40" />
                    <p className="flex-1 text-sm leading-relaxed sm:text-base" style={{ color: C.slate }}>
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <div className="mt-6 flex items-center gap-3 border-t pt-5" style={{ borderColor: C.border }}>
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ background: `linear-gradient(135deg, ${C.primary}, #6554C0)` }}
                      >
                        {t.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: C.navy }}>
                          {t.name}
                        </p>
                        <p className="text-xs" style={{ color: C.subtle }}>
                          {t.company}
                        </p>
                      </div>
                    </div>
                  </div>
                </MotionSection>
              ))}
            </div>

            <MotionSection delay={0.15} className="mx-auto mt-16 max-w-3xl">
              <div
                className={`p-8 sm:p-10 ${glass.card}`}
                style={{
                  background: "linear-gradient(135deg, rgba(222,235,255,0.9) 0%, rgba(255,255,255,0.75) 50%, rgba(227,252,239,0.85) 100%)",
                }}
              >
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                    style={{ background: C.card, boxShadow: "0 4px 16px rgba(9,30,66,0.08)" }}
                  >
                    <BrandMark size={40} />
                  </div>
                  <div>
                    <p className="text-base leading-relaxed sm:text-lg" style={{ color: C.navy }}>
                      &ldquo;I built Evitrace because I was tired of watching brilliant engineers get passed over for
                      promotions simply because they weren&apos;t good at bragging. Your code matters, but your career
                      data matters too.&rdquo;
                    </p>
                    <p className="mt-4 text-sm font-bold" style={{ color: C.primary }}>
                      - Founder, Evitrace
                    </p>
                  </div>
                </div>
              </div>
            </MotionSection>
          </div>
        </section>

        {/* Final CTA - Stripe / Atlassian style */}
        <section className="px-4 py-16 sm:px-6 sm:py-20">
          <MotionSection className="mx-auto max-w-5xl">
            <div
              className="overflow-hidden rounded-3xl px-8 py-16 text-center sm:px-16 sm:py-20"
              style={{
                background: `linear-gradient(135deg, ${C.navy} 0%, #0747A6 50%, ${C.primary} 100%)`,
                boxShadow: "0 32px 64px rgba(0, 82, 204, 0.25)",
              }}
            >
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Ready to build your case?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">
                Join hundreds of ambitious engineers taking control of their career trajectory today.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-8 text-sm font-bold transition-all hover:shadow-xl hover:-translate-y-0.5"
                  style={{ color: C.primary }}
                >
                  Create Your Free Brag Document
                  <ArrowRight size={16} />
                </button>
              </div>
              <p className="mt-6 text-sm text-white/60">Free during beta · No credit card required</p>
            </div>
          </MotionSection>
        </section>
      </main>

      <footer className="border-t py-12" style={{ borderColor: C.border, background: C.card }}>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark size={28} />
            <div>
              <p className="text-sm font-bold" style={{ color: C.navy }}>
                Evitrace
              </p>
              <p className="text-xs" style={{ color: C.subtle }}>
                Built for engineers, not HR.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm" style={{ color: C.subtle }}>
            <a href="#features" className="hover:text-[#0052CC] transition-colors">
              Features
            </a>
            <a href="#product" className="hover:text-[#0052CC] transition-colors">
              How it works
            </a>
            <button type="button" onClick={onLogin} className="hover:text-[#0052CC] transition-colors">
              Log in
            </button>
          </div>
          <p className="text-xs" style={{ color: C.subtle }}>
            © {new Date().getFullYear()} Evitrace
          </p>
        </div>
      </footer>
    </div>
  );
}
