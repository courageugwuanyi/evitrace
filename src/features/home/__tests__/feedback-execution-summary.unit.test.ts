import { describe, expect, it } from "vitest";

import { summarizeExecutionVectors } from "@/features/home/views/feedback-view";

describe("summarizeExecutionVectors", () => {
  it("counts submitted execution vectors anonymously", () => {
    const summary = summarizeExecutionVectors([
      { execution_vector: "meeting_expectations" },
      { execution_vector: "meeting_expectations" },
      { execution_vector: "executing_above" },
      { execution_vector: null },
    ]);

    expect(summary).toEqual([
      {
        value: "working_below",
        label: "Working below current level baseline",
        shortLabel: "Below baseline",
        count: 0,
      },
      {
        value: "meeting_expectations",
        label: "Fully meeting level expectations",
        shortLabel: "Meeting expectations",
        count: 2,
      },
      {
        value: "executing_above",
        label: "Actively executing at the next level up",
        shortLabel: "Above level",
        count: 1,
      },
    ]);
  });
});
