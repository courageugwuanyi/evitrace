import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Handshake,
  Stack,
  Target,
} from "@phosphor-icons/react";

export const WALK_STEPS = [
  { id: "save", label: "Save", icon: Stack, help: "Pick the win you want to keep." },
  { id: "match", label: "Match", icon: Target, help: "Choose the skills this work shows." },
  {
    id: "confirm",
    label: "Confirm",
    icon: Handshake,
    help: "Your manager agrees, or says it is not a fit.",
  },
  {
    id: "share",
    label: "Share",
    icon: FileText,
    help: "Your review summary builds itself from the answers.",
  },
] as const;

export type WalkStep = (typeof WALK_STEPS)[number]["id"];

const WINS = [
  { source: "GitHub", title: "Made checkout faster under heavy load" },
  { source: "PagerDuty", title: "Led the response to a cache outage" },
  { source: "1:1 note", title: "Mentored two engineers through design review" },
];

const SKILLS = ["System design", "Ownership", "Leadership"];

const rowClass =
  "flex w-full items-center justify-between gap-4 rounded-[10px] border px-4 py-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--s-ink)]";

const tone = (on: boolean) =>
  on
    ? "border-[var(--s-ink)] bg-[var(--s-raised)]"
    : "border-[var(--s-line)] hover:border-[var(--s-line-strong)]";

const Mark = ({ on }: { on: boolean }) => (
  <span
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-transparent bg-[var(--s-ink)] text-[var(--s-bg)]" : "border-[var(--s-line-strong)]"}`}
  >
    {on && <Check size={12} weight="bold" />}
  </span>
);

export const SiteWalkthrough = ({
  step,
  onStep,
}: {
  step: WalkStep;
  onStep: (step: WalkStep) => void;
}) => {
  const [win, setWin] = useState(0);
  const [skills, setSkills] = useState<string[]>(["System design", "Ownership"]);
  const [answers, setAnswers] = useState<Record<string, "yes" | "no">>({ "System design": "yes" });

  const index = WALK_STEPS.findIndex((item) => item.id === step);
  const confirmed = skills.filter((skill) => answers[skill] === "yes");

  const onTabKey = (event: React.KeyboardEvent) => {
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    const next = WALK_STEPS[(index + offset + WALK_STEPS.length) % WALK_STEPS.length].id;
    onStep(next);
    document.getElementById(`walk-tab-${next}`)?.focus();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Walkthrough steps"
          onKeyDown={onTabKey}
          className="flex min-w-0 gap-1 rounded-[12px] border border-[var(--s-line)] bg-[var(--s-card)] p-1 max-sm:w-full"
        >
          {WALK_STEPS.map((item) => {
            const on = item.id === step;
            return (
              <button
                key={item.id}
                id={`walk-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="walk-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => onStep(item.id)}
                className={`flex h-10 items-center justify-center gap-2 rounded-[8px] px-4 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--s-ink)] max-sm:flex-1 max-sm:px-1 ${on ? "bg-[var(--s-raised)] text-[var(--s-ink)]" : "text-[var(--s-mute)] hover:text-[var(--s-ink)]"}`}
              >
                <item.icon size={16} className="max-sm:hidden" />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex gap-1.5 max-sm:hidden">
          {[
            { label: "Previous step", icon: ArrowLeft, to: index - 1 },
            { label: "Next step", icon: ArrowRight, to: index + 1 },
          ].map((control) => (
            <button
              key={control.label}
              type="button"
              aria-label={control.label}
              disabled={!WALK_STEPS[control.to]}
              onClick={() => onStep(WALK_STEPS[control.to].id)}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--s-line)] bg-[var(--s-card)] transition-colors hover:border-[var(--s-line-strong)] disabled:opacity-40"
            >
              <control.icon size={16} />
            </button>
          ))}
        </div>
      </div>

      <div
        id="walk-panel"
        role="tabpanel"
        aria-labelledby={`walk-tab-${step}`}
        className="site-card mt-4 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--s-line)] px-5 py-3.5 text-[13px] text-[var(--s-mute)] sm:px-7">
          <span>{WALK_STEPS[index].help}</span>
          <span className="shrink-0">Example</span>
        </div>
        <div className="grid min-h-[340px] gap-8 p-5 sm:p-7 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
          <div className="space-y-2.5">
            {step === "save" &&
              WINS.map((item, itemIndex) => (
                <button
                  key={item.title}
                  type="button"
                  aria-pressed={win === itemIndex}
                  onClick={() => setWin(itemIndex)}
                  className={`${rowClass} ${tone(win === itemIndex)}`}
                >
                  <span>
                    <span className="block text-[13px] text-[var(--s-mute)]">{item.source}</span>
                    <span className="mt-0.5 block text-[15px] font-medium">{item.title}</span>
                  </span>
                  <Mark on={win === itemIndex} />
                </button>
              ))}

            {step === "match" &&
              SKILLS.map((skill) => {
                const on = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setSkills(on ? skills.filter((item) => item !== skill) : [...skills, skill])
                    }
                    className={`${rowClass} ${tone(on)}`}
                  >
                    <span className="text-[15px] font-medium">{skill}</span>
                    <Mark on={on} />
                  </button>
                );
              })}

            {step === "confirm" &&
              (skills.length === 0 ? (
                <p className="text-[15px] text-[var(--s-body)]">
                  No skills chosen yet. Go back to Match and pick one.
                </p>
              ) : (
                skills.map((skill) => (
                  <div key={skill} className={`${rowClass} border-[var(--s-line)]`}>
                    <span className="text-[15px] font-medium">{skill}</span>
                    <span className="flex gap-1.5">
                      {(["yes", "no"] as const).map((answer) => {
                        const on = answers[skill] === answer;
                        return (
                          <button
                            key={answer}
                            type="button"
                            aria-pressed={on}
                            aria-label={`${skill}: ${answer === "yes" ? "yes" : "not this skill"}`}
                            onClick={() => setAnswers({ ...answers, [skill]: answer })}
                            className={`h-9 rounded-[8px] border px-3 text-[13px] font-medium transition-colors ${
                              on
                                ? answer === "yes"
                                  ? "border-[var(--s-green)] text-[var(--s-green)]"
                                  : "border-[var(--s-amber)] text-[var(--s-amber)]"
                                : "border-[var(--s-line)] text-[var(--s-mute)] hover:text-[var(--s-ink)]"
                            }`}
                          >
                            {answer === "yes" ? "Yes" : "Not a fit"}
                          </button>
                        );
                      })}
                    </span>
                  </div>
                ))
              ))}

            {step === "share" && (
              <div className="rounded-[10px] border border-[var(--s-line)] p-5 sm:p-6">
                <p className="text-[13px] text-[var(--s-mute)]">Review summary</p>
                <p className="mt-1 text-lg font-medium">{WINS[win].title}</p>
                <ul className="mt-5 divide-y divide-[var(--s-line)]">
                  {SKILLS.map((skill) => {
                    const ok = confirmed.includes(skill);
                    return (
                      <li key={skill} className="flex justify-between gap-4 py-3 text-[15px]">
                        {skill}
                        <span className={ok ? "text-[var(--s-green)]" : "text-[var(--s-amber)]"}>
                          {ok ? "Confirmed" : "Needs proof"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <aside className="flex flex-col justify-between gap-8 border-[var(--s-line)] max-lg:border-t max-lg:pt-6 lg:border-l lg:pl-12">
            <dl className="space-y-5 text-[15px]" aria-live="polite">
              <div>
                <dt className="text-[13px] text-[var(--s-mute)]">Saved work</dt>
                <dd className="mt-1">{WINS[win].title}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--s-mute)]">Skills chosen</dt>
                <dd className="mt-1">{skills.join(", ") || "None yet"}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--s-mute)]">Confirmed by manager</dt>
                <dd className="mt-1">
                  {confirmed.length} of {skills.length}
                </dd>
              </div>
            </dl>
            {WALK_STEPS[index + 1] && (
              <button
                type="button"
                onClick={() => onStep(WALK_STEPS[index + 1].id)}
                className="inline-flex h-11 w-fit items-center gap-2 rounded-[10px] bg-[var(--s-ink)] px-5 text-sm font-medium text-[var(--s-bg)] transition-opacity hover:opacity-85"
              >
                Next: {WALK_STEPS[index + 1].label}
                <ArrowRight size={15} />
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
