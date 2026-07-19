import { describe, expect, it } from "vitest";
import {
  getObjectiveArtifactStoragePath,
  guessMimeFromFileName,
  isObjectiveArtifactRef,
  OBJECTIVE_ARTIFACT_REF_PREFIX,
  toObjectiveArtifactStorageRef,
} from "@/lib/api/objective-artifacts";

describe("objective artifact storage refs", () => {
  const path =
    "d696df02-6df0-4828-a6c8-dd8ee42cfaa9/00000000-0000-4000-8000-000000001012/1784327624430-ccma-migration-report-flow-diagram.png";

  it("builds an opaque storage ref instead of a public URL", () => {
    expect(toObjectiveArtifactStorageRef(path)).toBe(`${OBJECTIVE_ARTIFACT_REF_PREFIX}${path}`);
  });

  it("parses storage refs", () => {
    expect(getObjectiveArtifactStoragePath(toObjectiveArtifactStorageRef(path))).toBe(path);
    expect(isObjectiveArtifactRef(toObjectiveArtifactStorageRef(path))).toBe(true);
  });

  it("parses legacy public Supabase object URLs", () => {
    const legacyUrl = `https://sljzzqxjwtqdzltrjrhc.supabase.co/storage/v1/object/public/objective-artifacts/${path}`;
    expect(getObjectiveArtifactStoragePath(legacyUrl)).toBe(path);
    expect(isObjectiveArtifactRef(legacyUrl)).toBe(true);
  });

  it("parses legacy signed Supabase object URLs", () => {
    const signedUrl = `https://example.supabase.co/storage/v1/object/sign/objective-artifacts/${path}?token=abc`;
    expect(getObjectiveArtifactStoragePath(signedUrl)).toBe(path);
  });

  it("leaves external links alone", () => {
    expect(getObjectiveArtifactStoragePath("https://example.com/doc.pdf")).toBeNull();
    expect(isObjectiveArtifactRef("https://example.com/doc.pdf")).toBe(false);
  });

  it("guesses preview mime types from file names", () => {
    expect(guessMimeFromFileName("notes.md")).toBe("text/markdown;charset=utf-8");
    expect(guessMimeFromFileName("diagram.PNG")).toBe("image/png");
    expect(guessMimeFromFileName("report.pdf")).toBe("application/pdf");
  });
});
