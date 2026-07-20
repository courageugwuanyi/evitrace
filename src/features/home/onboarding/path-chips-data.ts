import type { RoleIntent } from "@/lib/analytics/events";

export type PathChipId = RoleIntent;

export type PathChip = {
  id: PathChipId;
  label: string;
  /** Plain-language description shown under the label. */
  examples: string;
  /** Profile level hints written when the chip is chosen. */
  currentLevel: string;
  targetLevel: string;
};

/** Path choices for first-run setup. Internal enums stay junior_to_mid etc. */
export const PATH_CHIPS: readonly PathChip[] = [
  {
    id: "junior_to_mid",
    label: "Growing into a mid-level engineer role",
    examples:
      "You are earlier in your career. Your goal is to own bigger pieces of work with less help.",
    currentLevel: "Early career engineer",
    targetLevel: "Mid-level engineer",
  },
  {
    id: "mid_to_senior",
    label: "Growing into a senior engineer role",
    examples:
      "You already deliver solid work. Your goal is harder problems, clearer ownership, and helping others.",
    currentLevel: "Mid-level engineer",
    targetLevel: "Senior engineer",
  },
  {
    id: "senior_to_staff",
    label: "Growing into a staff or principal role",
    examples:
      "You already lead as a senior. Your goal is wider impact across teams and bigger technical decisions.",
    currentLevel: "Senior engineer",
    targetLevel: "Staff or principal engineer",
  },
  {
    id: "manager",
    label: "Becoming a people manager",
    examples: "Your goal is leading a team: coaching people, not only writing code.",
    currentLevel: "Senior engineer or lead",
    targetLevel: "Engineering manager",
  },
  {
    id: "other",
    label: "Something else / not sure yet",
    examples: "A different path, still exploring, or you will set this later in Settings.",
    currentLevel: "Engineer",
    targetLevel: "Next level",
  },
] as const;

export function getPathChip(id: PathChipId): PathChip {
  return PATH_CHIPS.find((chip) => chip.id === id) ?? PATH_CHIPS[PATH_CHIPS.length - 1];
}
