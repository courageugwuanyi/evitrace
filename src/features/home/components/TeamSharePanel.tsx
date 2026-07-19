import { useEffect, useState } from "react";
import { ExternalLink, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  createTeamSharedResource,
  listTeamSharedResources,
  TEAM_SHARE_KINDS,
  teamShareKindLabel,
  type TeamShareKind,
  type TeamSharedResource,
} from "@/lib/api/team-shared-resources";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { Badge, C, Card, PrimaryBtn } from "@/features/home/shared/ui-kit";

const kindTone = (
  kind: TeamShareKind,
): "neutral" | "success" | "warning" | "info" => {
  switch (kind) {
    case "resource":
      return "info";
    case "idea":
      return "neutral";
    case "review":
      return "warning";
    case "feedback":
      return "success";
    default:
      return "neutral";
  }
};

export function TeamSharePanel({
  mode,
  reportEngineerIds = [],
}: {
  mode: "manager" | "engineer";
  reportEngineerIds?: string[];
}) {
  const [items, setItems] = useState<TeamSharedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [kind, setKind] = useState<TeamShareKind>("resource");
  const [title, setTitle] = useState("");
  const [urlContext, setUrlContext] = useState("");
  const [body, setBody] = useState("");

  const loadItems = async () => {
    setLoading(true);
    try {
      const rows = await listTeamSharedResources(20);
      setItems(rows);
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to load team updates."));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mode !== "manager" || submitting) return;
    setSubmitting(true);
    try {
      await createTeamSharedResource({
        title,
        kind,
        urlContext,
        body,
        reportEngineerIds,
      });
      setTitle("");
      setUrlContext("");
      setBody("");
      setKind("resource");
      toast.success("Shared with your team.");
      await loadItems();
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to share team update."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Megaphone size={16} style={{ color: C.primary }} />
            <div className="text-sm font-bold" style={{ color: C.navy }}>
              {mode === "manager" ? "Team updates" : "From your manager"}
            </div>
          </div>
          <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
            {mode === "manager"
              ? "Share resources, ideas, reviews, or common feedback with your whole team."
              : "Updates your manager shared with the team."}
          </div>
        </div>
      </div>

      {mode === "manager" && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {TEAM_SHARE_KINDS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setKind(option)}
                className="px-2.5 h-7 text-xs font-semibold rounded-full border transition-colors"
                style={{
                  background: kind === option ? C.primarySoft : "#F4F5F7",
                  color: kind === option ? C.primary : C.slate,
                  borderColor: kind === option ? C.primary : "transparent",
                }}
              >
                {teamShareKindLabel(option)}
              </button>
            ))}
          </div>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
            required
            className="h-9 w-full rounded-md border px-3 text-sm outline-none"
            style={{ borderColor: C.border, color: C.navy }}
          />
          <input
            value={urlContext}
            onChange={(event) => setUrlContext(event.target.value)}
            placeholder="Link (optional)"
            className="h-9 w-full rounded-md border px-3 text-sm outline-none"
            style={{ borderColor: C.border, color: C.navy }}
          />
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Note or details (optional)"
            rows={3}
            className="w-full rounded-md border px-3 py-2 text-sm outline-none resize-y min-h-[72px]"
            style={{ borderColor: C.border, color: C.navy }}
          />
          <PrimaryBtn type="submit" disabled={submitting || !title.trim()}>
            <Plus size={14} />
            {submitting ? "Sharing..." : "Share with team"}
          </PrimaryBtn>
        </form>
      )}

      <div className="mt-4 divide-y" style={{ borderColor: C.border }}>
        {loading ? (
          <div className="py-6 text-sm" style={{ color: C.subtle }}>
            Loading updates...
          </div>
        ) : items.length === 0 ? (
          <div className="py-6 text-sm" style={{ color: C.subtle }}>
            {mode === "manager"
              ? "No team updates yet. Share the first one above."
              : "No team updates from your manager yet."}
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="py-3 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone={kindTone(item.kind)}>{teamShareKindLabel(item.kind)}</Badge>
                    <span className="text-sm font-semibold" style={{ color: C.navy }}>
                      {item.title}
                    </span>
                  </div>
                  {item.body?.trim() && (
                    <p className="text-xs mt-1 leading-snug" style={{ color: C.slate }}>
                      {item.body}
                    </p>
                  )}
                </div>
                {item.urlContext ? (
                  <a
                    href={item.urlContext}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                    style={{ color: C.primary }}
                  >
                    Open
                    <ExternalLink size={12} />
                  </a>
                ) : null}
              </div>
              <div className="text-[11px]" style={{ color: C.subtle }}>
                {new Date(item.createdAt).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
