import { describe, expect, it } from "vitest";

import {
  isTeamShareKind,
  mapTeamSharedResourceRow,
  teamShareKindLabel,
} from "@/lib/api/team-shared-resources";

describe("team shared resources helpers", () => {
  it("maps database rows into team share models", () => {
    expect(
      mapTeamSharedResourceRow({
        id: "res-1",
        author_id: "mgr-1",
        title: "Sprint retro notes",
        url_context: "https://example.com/retro",
        body: "Please read before Friday",
        kind: "review",
        created_at: "2026-07-19T10:00:00.000Z",
      }),
    ).toEqual({
      id: "res-1",
      authorId: "mgr-1",
      title: "Sprint retro notes",
      urlContext: "https://example.com/retro",
      body: "Please read before Friday",
      kind: "review",
      createdAt: "2026-07-19T10:00:00.000Z",
    });
  });

  it("falls back to resource kind for unknown values", () => {
    expect(
      mapTeamSharedResourceRow({
        id: "res-2",
        author_id: "mgr-1",
        title: "Legacy row",
        url_context: null,
        body: null,
        kind: "unknown",
        created_at: "2026-07-19T10:00:00.000Z",
      }).kind,
    ).toBe("resource");
  });

  it("validates and labels kinds", () => {
    expect(isTeamShareKind("idea")).toBe(true);
    expect(isTeamShareKind("other")).toBe(false);
    expect(teamShareKindLabel("feedback")).toBe("Feedback");
    expect(teamShareKindLabel("resource")).toBe("Resource");
  });
});
