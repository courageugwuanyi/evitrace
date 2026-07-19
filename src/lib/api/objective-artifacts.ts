import { supabase } from "@/lib/supabase";

const BUCKET = "objective-artifacts";
/** Matches storage.buckets.file_size_limit for objective-artifacts (10 MB). */
export const OBJECTIVE_ARTIFACT_MAX_BYTES = 10 * 1024 * 1024;
/** Opaque storage reference stored in objectives JSON instead of a public URL. */
export const OBJECTIVE_ARTIFACT_REF_PREFIX = `storage://${BUCKET}/`;
const BLOB_URL_REVOKE_MS = 60_000;

const ensureObjectiveArtifactsBucket = async () => {
  const { error } = await (supabase as any).rpc("ensure_objective_artifacts_bucket");
  if (error) {
    // Older environments may not have the RPC yet; continue and let upload surface the real error.
    console.warn("[objective-artifacts] ensure bucket rpc skipped:", error.message);
  }
};

export const toObjectiveArtifactStorageRef = (path: string): string =>
  `${OBJECTIVE_ARTIFACT_REF_PREFIX}${path.replace(/^\/+/, "")}`;

/**
 * Resolves a stored attachment value to a storage object path.
 * Supports new `storage://objective-artifacts/...` refs and legacy public/signed Supabase URLs.
 */
export const getObjectiveArtifactStoragePath = (storedUrl: string): string | null => {
  const trimmed = storedUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(OBJECTIVE_ARTIFACT_REF_PREFIX)) {
    const path = trimmed.slice(OBJECTIVE_ARTIFACT_REF_PREFIX.length);
    return path.length > 0 ? path : null;
  }

  const match = trimmed.match(
    /\/storage\/v1\/object\/(?:public|sign)\/objective-artifacts\/(.+?)(?:\?|$)/i,
  );
  if (!match?.[1]) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
};

export const isObjectiveArtifactRef = (storedUrl: string): boolean =>
  getObjectiveArtifactStoragePath(storedUrl) != null;

export const guessMimeFromFileName = (fileName: string): string => {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) return "text/markdown;charset=utf-8";
  if (lower.endsWith(".txt")) return "text/plain;charset=utf-8";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".doc")) return "application/msword";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".ppt")) return "application/vnd.ms-powerpoint";
  if (lower.endsWith(".pptx")) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  return "application/octet-stream";
};

const toPreviewBlob = async (data: Blob, fileName: string): Promise<Blob> => {
  if (data.type && data.type !== "application/octet-stream") return data;
  return new Blob([await data.arrayBuffer()], { type: guessMimeFromFileName(fileName) });
};

/**
 * Opens an attachment after an authenticated storage download.
 * Uses a same-origin blob URL so the browser never navigates to Supabase
 * and unsigned users cannot reuse the address-bar link.
 */
export const openObjectiveArtifactUrl = async (storedUrl: string): Promise<void> => {
  const path = getObjectiveArtifactStoragePath(storedUrl);
  if (!path) {
    window.open(storedUrl, "_blank", "noopener,noreferrer");
    return;
  }

  // Open synchronously with the user gesture so pop-up blockers allow the tab.
  const preview = window.open("about:blank", "_blank");
  if (!preview) {
    throw new Error("Pop-up blocked. Allow pop-ups for this site to open attachments.");
  }

  try {
    const { data, error } = await supabase.storage.from(BUCKET).download(path);
    if (error || !data) {
      preview.close();
      throw error ?? new Error("Unable to open attachment.");
    }

    const fileName = path.split("/").pop() ?? "attachment";
    const blob = await toPreviewBlob(data, fileName);
    const objectUrl = URL.createObjectURL(blob);
    preview.location.replace(objectUrl);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), BLOB_URL_REVOKE_MS);
  } catch (error) {
    try {
      preview.close();
    } catch {
      // Ignore close failures on already-closed tabs.
    }
    throw error;
  }
};

export const uploadObjectiveArtifact = async (args: {
  userId: string;
  objectiveId: string;
  file: File;
}): Promise<{ label: string; url: string }> => {
  if (args.file.size > OBJECTIVE_ARTIFACT_MAX_BYTES) {
    throw new Error("Files must be 10 MB or smaller.");
  }

  const safeName = args.file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${args.userId}/${args.objectiveId}/${Date.now()}-${safeName}`;

  await ensureObjectiveArtifactsBucket();

  const attemptUpload = async () =>
    supabase.storage.from(BUCKET).upload(path, args.file, {
      upsert: false,
      contentType: args.file.type || "application/octet-stream",
    });

  let { error: uploadError } = await attemptUpload();
  if (uploadError && /bucket not found/i.test(uploadError.message)) {
    await ensureObjectiveArtifactsBucket();
    ({ error: uploadError } = await attemptUpload());
  }
  if (uploadError) {
    if (/bucket not found/i.test(uploadError.message)) {
      throw new Error(
        "Storage bucket is not set up yet. Apply the latest Supabase migrations (objective-artifacts), then try again.",
      );
    }
    if (/maximum allowed size|payload too large|entity too large|file size/i.test(uploadError.message)) {
      throw new Error("Files must be 10 MB or smaller.");
    }
    throw uploadError;
  }

  return {
    label: args.file.name,
    url: toObjectiveArtifactStorageRef(path),
  };
};
