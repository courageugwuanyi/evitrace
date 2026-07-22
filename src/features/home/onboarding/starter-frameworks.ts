import type { RoleIntent } from "@/lib/analytics/events";
import {
  JUNIOR_MID_STARTER_DESCRIPTION,
  JUNIOR_MID_STARTER_MATRIX,
  JUNIOR_MID_STARTER_NAME,
} from "@/features/home/onboarding/junior-mid-starter";

/**
 * Built-in starter skills lists, one per "next career step" path chip.
 *
 * Each career step (role_intent) maps to a built-in (system default) competency
 * framework plus the first-run copy shown on the dashboard activation card. The
 * matrices below are mirrored in the Supabase seed migration
 * (202607221400_role_based_starter_frameworks.sql); keep both in sync.
 */

export type StarterFramework = {
  /** Built-in framework name, matched against competency_frameworks.name. */
  frameworkName: string;
  /** Built-in framework description used when a copy has to be created. */
  frameworkDescription: string;
  /** Category matrix seeded for this starter. */
  matrix: {
    categories: Record<string, { summary: string; items: readonly string[] }>;
  };
  /** One-line blurb under the "Get started" heading. */
  cardBlurb: string;
  /** Primary button label when no framework is active yet. */
  applyLabel: string;
  /** Secondary button label when a framework is already active. */
  switchLabel: string;
};

const SENIOR_STARTER_NAME = "Senior engineer starter skills";
const SENIOR_STARTER_DESCRIPTION =
  "Starter template. Replace with your company's skills list later. Aimed at mid-level engineers growing into a senior role.";

export const SENIOR_STARTER_MATRIX = {
  categories: {
    "Technical Leadership": {
      summary: "Sets the technical direction for a feature area others build on.",
      items: [
        "Drives the design of a significant feature or service end-to-end.",
        "Raises the quality bar through standards, reviews, and examples.",
        "Resolves ambiguous technical problems with a clear recommendation.",
      ],
    },
    "System Design": {
      summary: "Designs reliable systems that scale with the team and traffic.",
      items: [
        "Designs services with clear boundaries, failure modes, and trade-offs.",
        "Plans for scale, cost, and operability before problems appear.",
        "Writes design docs that align several engineers on an approach.",
      ],
    },
    Ownership: {
      summary: "Owns outcomes for a whole area, not just assigned tickets.",
      items: [
        "Owns a service or product area through launch and iteration.",
        "Anticipates risks and drives mitigations without being asked.",
        "Leads incident response and follows through on remediation.",
      ],
    },
    "Collaboration & Influence": {
      summary: "Moves work forward across people and teams.",
      items: [
        "Builds agreement across engineers with differing opinions.",
        "Partners with product and design to shape scope and sequencing.",
        "Influences decisions with data and clear reasoning, not authority.",
      ],
    },
    Delivery: {
      summary: "Ships meaningful work predictably and de-risks the plan.",
      items: [
        "Breaks large efforts into milestones with clear Done criteria.",
        "Surfaces risks and renegotiates scope early to protect dates.",
        "Removes blockers for the team to keep delivery on track.",
      ],
    },
    Mentorship: {
      summary: "Grows the engineers around you.",
      items: [
        "Mentors mid-level engineers toward independent delivery.",
        "Gives specific, actionable feedback in reviews and 1:1s.",
        "Creates docs, runbooks, or patterns the team reuses.",
      ],
    },
    Communication: {
      summary: "Communicates clearly with technical and non-technical audiences.",
      items: [
        "Writes clear proposals, updates, and technical decisions.",
        "Explains trade-offs so stakeholders can make informed calls.",
        "Keeps managers and partners aligned on status and risk.",
      ],
    },
    "Impact & Judgment": {
      summary: "Chooses high-leverage work and decides well under uncertainty.",
      items: [
        "Prioritizes work by business and user impact.",
        "Makes sound calls with incomplete data and explains the why.",
        "Knows when to invest in quality versus when to ship.",
      ],
    },
    "Reliability & Operations": {
      summary: "Keeps owned systems healthy in production.",
      items: [
        "Defines monitoring, alerting, and SLOs for owned services.",
        "Improves resilience through testing and safe rollouts.",
        "Leads on-call practices that reduce repeat incidents.",
      ],
    },
    "Continuous Improvement": {
      summary: "Raises the team's effectiveness over time.",
      items: [
        "Identifies and removes recurring sources of toil.",
        "Improves processes, tooling, or architecture with measurable wins.",
        "Turns postmortems and retros into lasting changes.",
      ],
    },
  },
} as const;

const STAFF_STARTER_NAME = "Staff engineer starter skills";
const STAFF_STARTER_DESCRIPTION =
  "Starter template. Replace with your company's skills list later. Aimed at senior engineers growing into a staff or principal role.";

export const STAFF_STARTER_MATRIX = {
  categories: {
    "Technical Strategy": {
      summary: "Shapes technical direction that spans multiple teams or quarters.",
      items: [
        "Defines multi-quarter technical strategy for a domain.",
        "Aligns architecture with business and product direction.",
        "Makes build, buy, or deprecate calls with clear reasoning.",
      ],
    },
    "Cross-Team Architecture": {
      summary: "Designs systems and interfaces used across many teams.",
      items: [
        "Designs shared platforms, APIs, or standards adopted org-wide.",
        "Balances local team needs against system-wide consistency.",
        "Plans large migrations with minimal disruption.",
      ],
    },
    "Organizational Impact": {
      summary: "Creates leverage well beyond a single team.",
      items: [
        "Solves problems that unblock multiple teams at once.",
        "Spots gaps between teams and drives them to resolution.",
        "Ties technical work to measurable business outcomes.",
      ],
    },
    "Influence Without Authority": {
      summary: "Moves the organization through trust and clarity.",
      items: [
        "Builds cross-team alignment on contentious decisions.",
        "Persuades leaders and peers with evidence and options.",
        "Creates followership around a technical vision.",
      ],
    },
    "Execution at Scale": {
      summary: "Delivers large, ambiguous initiatives to completion.",
      items: [
        "Leads multi-team programs from framing to launch.",
        "Sequences work to show value early and reduce risk.",
        "Keeps large efforts unblocked and accountable.",
      ],
    },
    "Mentorship & Multiplier": {
      summary: "Raises the ceiling for engineers across the org.",
      items: [
        "Mentors senior engineers toward broader scope.",
        "Sets patterns and reviews that lift many teams.",
        "Grows other leaders, not just individual contributors.",
      ],
    },
    "Communication & Alignment": {
      summary: "Communicates strategy clearly to any audience.",
      items: [
        "Writes crisp strategy docs and technical visions.",
        "Translates deep technical trade-offs for executives.",
        "Drives written alignment across distributed teams.",
      ],
    },
    "Judgment & Trade-offs": {
      summary: "Makes high-stakes calls with long-term consequences.",
      items: [
        "Weighs risk, cost, and speed on org-level decisions.",
        "Prevents expensive mistakes before they ship.",
        "Knows which problems to solve now versus later.",
      ],
    },
    "Reliability & Risk": {
      summary: "Owns reliability and risk for critical systems.",
      items: [
        "Sets reliability standards and reviews for critical paths.",
        "Leads response and prevention for the hardest incidents.",
        "Identifies systemic risks and drives long-term fixes.",
      ],
    },
    "Technical Direction": {
      summary: "Sets and communicates where the technology is heading.",
      items: [
        "Maintains a clear technical roadmap for a domain.",
        "Champions investments that pay off across quarters.",
        "Retires legacy approaches with a credible path forward.",
      ],
    },
  },
} as const;

const MANAGER_STARTER_NAME = "Engineering manager starter skills";
const MANAGER_STARTER_DESCRIPTION =
  "Starter template. Replace with your company's skills list later. Aimed at senior engineers or leads becoming a people manager.";

export const MANAGER_STARTER_MATRIX = {
  categories: {
    "People Leadership": {
      summary: "Leads a team through clarity, trust, and care.",
      items: [
        "Sets clear expectations and direction for each report.",
        "Builds trust through consistent, honest 1:1s.",
        "Creates a safe environment where people do their best work.",
      ],
    },
    "Coaching & Growth": {
      summary: "Helps each engineer grow toward their next level.",
      items: [
        "Co-creates growth plans tied to real work.",
        "Coaches through challenges instead of taking over.",
        "Sponsors people for stretch opportunities.",
      ],
    },
    "Delivery & Execution": {
      summary: "Ensures the team ships the right things reliably.",
      items: [
        "Turns goals into a plan the team can execute.",
        "Tracks progress and unblocks the team early.",
        "Balances speed, quality, and sustainable pace.",
      ],
    },
    "Team Health": {
      summary: "Builds a healthy, resilient team culture.",
      items: [
        "Monitors morale and workload, and acts on it.",
        "Handles conflict directly and fairly.",
        "Improves ways of working through retros.",
      ],
    },
    "Stakeholder Communication": {
      summary: "Keeps partners and leaders informed and aligned.",
      items: [
        "Communicates status, risks, and trade-offs clearly.",
        "Represents the team's work to leadership.",
        "Manages expectations across product and partners.",
      ],
    },
    "Hiring & Team Building": {
      summary: "Builds a strong, well-rounded team.",
      items: [
        "Runs a fair, effective hiring process.",
        "Onboards new hires to productivity quickly.",
        "Shapes team composition for current and future needs.",
      ],
    },
    "Planning & Prioritization": {
      summary: "Focuses the team on the highest-impact work.",
      items: [
        "Prioritizes work by impact and capacity.",
        "Says no or later to protect focus.",
        "Plans across quarters with realistic commitments.",
      ],
    },
    "Feedback & Performance": {
      summary: "Drives performance through honest, timely feedback.",
      items: [
        "Gives specific praise and corrective feedback promptly.",
        "Runs fair, evidence-based performance reviews.",
        "Addresses underperformance with clarity and support.",
      ],
    },
    "Cross-Functional Collaboration": {
      summary: "Partners well beyond the engineering team.",
      items: [
        "Builds strong partnerships with product and design.",
        "Resolves cross-team dependencies and conflicts.",
        "Aligns the team's work with company priorities.",
      ],
    },
    "Strategy & Vision": {
      summary: "Connects daily work to a longer-term direction.",
      items: [
        "Sets a clear vision and goals for the team.",
        "Helps the team see how their work matters.",
        "Plans ahead for the team's growth and scope.",
      ],
    },
  },
} as const;

const MID_STARTER: StarterFramework = {
  frameworkName: JUNIOR_MID_STARTER_NAME,
  frameworkDescription: JUNIOR_MID_STARTER_DESCRIPTION,
  matrix: JUNIOR_MID_STARTER_MATRIX,
  cardBlurb:
    "Add a starter skills list for mid-level engineers. Then save one example from work you already shipped.",
  applyLabel: "Use mid-level starter skills",
  switchLabel: "Switch to mid-level starter",
};

const SENIOR_STARTER: StarterFramework = {
  frameworkName: SENIOR_STARTER_NAME,
  frameworkDescription: SENIOR_STARTER_DESCRIPTION,
  matrix: SENIOR_STARTER_MATRIX,
  cardBlurb:
    "Add a starter skills list for senior engineers. Then save one example from work you already shipped.",
  applyLabel: "Use senior starter skills",
  switchLabel: "Switch to senior starter",
};

const STAFF_STARTER: StarterFramework = {
  frameworkName: STAFF_STARTER_NAME,
  frameworkDescription: STAFF_STARTER_DESCRIPTION,
  matrix: STAFF_STARTER_MATRIX,
  cardBlurb:
    "Add a starter skills list for staff and principal engineers. Then save one example from work you already led.",
  applyLabel: "Use staff starter skills",
  switchLabel: "Switch to staff starter",
};

const MANAGER_STARTER: StarterFramework = {
  frameworkName: MANAGER_STARTER_NAME,
  frameworkDescription: MANAGER_STARTER_DESCRIPTION,
  matrix: MANAGER_STARTER_MATRIX,
  cardBlurb:
    "Add a starter skills list for engineering managers. Then save one example from work you already led.",
  applyLabel: "Use manager starter skills",
  switchLabel: "Switch to manager starter",
};

/** "Something else / not sure yet" reuses the mid-level default with neutral copy. */
const OTHER_STARTER: StarterFramework = {
  frameworkName: JUNIOR_MID_STARTER_NAME,
  frameworkDescription: JUNIOR_MID_STARTER_DESCRIPTION,
  matrix: JUNIOR_MID_STARTER_MATRIX,
  cardBlurb:
    "Add a starter skills list to track your growth. Then save one example from work you already shipped.",
  applyLabel: "Use starter skills",
  switchLabel: "Switch to starter skills",
};

const STARTER_FRAMEWORKS: Record<RoleIntent, StarterFramework> = {
  junior_to_mid: MID_STARTER,
  mid_to_senior: SENIOR_STARTER,
  senior_to_staff: STAFF_STARTER,
  manager: MANAGER_STARTER,
  other: OTHER_STARTER,
};

/**
 * Resolve the starter skills list for a career step. Unknown or missing intents
 * fall back to the mid-level default so the activation card always works.
 */
export function getStarterFramework(roleIntent: string | null | undefined): StarterFramework {
  if (roleIntent && roleIntent in STARTER_FRAMEWORKS) {
    return STARTER_FRAMEWORKS[roleIntent as RoleIntent];
  }
  return MID_STARTER;
}
