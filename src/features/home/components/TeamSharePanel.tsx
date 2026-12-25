import { useEffect, useState } from "react";
import { ChevronDown, ExternalLink, Megaphone, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import {
  TEAM_SHARE_KINDS,
  TEAM_SHARE_PAGE_SIZE,
  createTeamSharedResource,
  deleteTeamSharedResource,
  listTeamSharedResources,
  teamShareKindLabel,
  updateTeamSharedResource,
  type TeamShareKind,
  type TeamSharedResource,
} from "@/lib/api/team-shared-resources";
import { useAuth } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { Badge, C, Card, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";

const kindTone = (kind: TeamShareKind): "neutral" | "success" | "warning" | "info" => {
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

const engineerCollapseKey = "evitrace.teamShare.engineerExpanded";

type Draft = {
  kind: TeamShareKind;
  title: string;
  urlContext: string;
  body: string;
};

const emptyDraft = (): Draft => ({
  kind: "resource",
  title: "",
  urlContext: "",
  body: "",
});

function ShareComposer({
  draft,
  onChange,
  onSubmit,
  onCancel,
  submitting,
  submitLabel,
}: {
  draft: Draft;
  onChange: (next: Draft) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel?: () => void;
  submitting: boolean;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {TEAM_SHARE_KINDS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange({ ...draft, kind: option })}
            className="px-2.5 h-7 text-xs font-semibold rounded-full border transition-colors"
            style={{
              background: draft.kind === option ? C.primarySoft : "var(--ev-muted)",
              color: draft.kind === option ? C.primary : C.slate,
              borderColor: draft.kind === option ? C.primary : "transparent",
            }}
          >
            {teamShareKindLabel(option)}
          </button>
        ))}
      </div>
      <input
        value={draft.title}
        onChange={(event) => onChange({ ...draft, title: event.target.value })}
        placeholder="Title"
        required
        className="h-9 w-full rounded-md border px-3 text-sm outline-none"
        style={{ borderColor: C.border, color: C.navy }}
      />
      <input
        value={draft.urlContext}
        onChange={(event) => onChange({ ...draft, urlContext: event.target.value })}
        placeholder="Link (optional)"
        className="h-9 w-full rounded-md border px-3 text-sm outline-none"
        style={{ borderColor: C.border, color: C.navy }}
      />
      <textarea
        value={draft.body}
        onChange={(event) => onChange({ ...draft, body: event.target.value })}
        placeholder="Note or details (optional)"
        rows={2}
        className="w-full rounded-md border px-3 py-2 text-sm outline-none resize-y min-h-[56px]"
        style={{ borderColor: C.border, color: C.navy }}
      />
      <div className="flex items-center gap-2">
        <PrimaryBtn type="submit" disabled={submitting || !draft.title.trim()}>
          <Plus size={14} />
          {submitting ? "Saving..." : submitLabel}
        </PrimaryBtn>
        {onCancel ? (
          <GhostBtn type="button" onClick={onCancel} disabled={submitting}>
            Cancel
          </GhostBtn>
        ) : null}
      </div>
    </form>
  );
}

export function TeamSharePanel({
  mode,
  reportEngineerIds = [],
}: {
  mode: "manager" | "engineer";
  reportEngineerIds?: string[];
}) {
  const { userId } = useAuth();
  const [items, setItems] = useState<TeamSharedResource[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(emptyDraft);
  const [expanded, setExpanded] = useState(() => {
    if (mode === "manager") return true;
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(engineerCollapseKey) === "1";
  });

  const loadPage = async (offset: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const page = await listTeamSharedResources({
        limit: TEAM_SHARE_PAGE_SIZE,
        offset,
      });
      setItems((prev) => (append ? [...prev, ...page.items] : page.items));
      setHasMore(page.hasMore);
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to load team updates."));
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    void loadPage(0, false);
  }, []);

  useEffect(() => {
    if (mode !== "engineer" || typeof window === "undefined") return;
    window.sessionStorage.setItem(engineerCollapseKey, expanded ? "1" : "0");
  }, [expanded, mode]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mode !== "manager" || submitting) return;
    setSubmitting(true);
    try {
      await createTeamSharedResource({
        title: draft.title,
        kind: draft.kind,
        urlContext: draft.urlContext,
        body: draft.body,
        reportEngineerIds,
      });
      setDraft(emptyDraft());
      setComposeOpen(false);
      toast.success("Shared with your team.");
      await loadPage(0, false);
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to share team update."));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item: TeamSharedResource) => {
    setEditingId(item.id);
    setEditDraft({
      kind: item.kind,
      title: item.title,
      urlContext: item.urlContext,
      body: item.body ?? "",
    });
    setComposeOpen(false);
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingId || submitting) return;
    setSubmitting(true);
    try {
      const updated = await updateTeamSharedResource({
        id: editingId,
        title: editDraft.title,
        kind: editDraft.kind,
        urlContext: editDraft.urlContext,
        body: editDraft.body,
      });
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setEditingId(null);
      toast.success("Update saved.");
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to update team share."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: TeamSharedResource) => {
    if (submitting) return;
    const confirmed = window.confirm(`Delete “${item.title}”? Your team will no longer see it.`);
    if (!confirmed) return;
    setSubmitting(true);
    try {
      await deleteTeamSharedResource(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      if (editingId === item.id) setEditingId(null);
      toast.success("Update deleted.");
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Failed to delete team share."));
    } finally {
      setSubmitting(false);
    }
  };

  // Engineers with nothing shared: don't reserve dashboard space.
  if (mode === "engineer" && !loading && items.length === 0) {
    return null;
  }

  const latest = items[0];
  const summaryLabel =
    mode === "manager"
      ? items.length === 0
        ? "Share resources, ideas, or feedback with your team"
        : `${items.length}${hasMore ? "+" : ""} recent update${items.length === 1 ? "" : "s"}`
      : latest
        ? `Latest: ${latest.title}`
        : "Updates from your manager";

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={expanded}
      >
        <div className="min-w-0 flex items-start gap-2.5">
          <Megaphone size={16} className="mt-0.5 shrink-0" style={{ color: C.primary }} />
          <div className="min-w-0">
            <div className="text-sm font-bold" style={{ color: C.navy }}>
              {mode === "manager" ? "Team updates" : "From your manager"}
              {!loading && items.length > 0 ? (
                <span className="ml-2 text-xs font-semibold" style={{ color: C.subtle }}>
                  {items.length}
                  {hasMore ? "+" : ""}
                </span>
              ) : null}
            </div>
            <div className="text-xs mt-0.5 truncate" style={{ color: C.subtle }}>
              {loading ? "Loading updates..." : summaryLabel}
            </div>
          </div>
        </div>
        <ChevronDown
          size={16}
          className="shrink-0 transition-transform"
          style={{
            color: C.subtle,
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      {expanded ? (
        <div className="px-4 pb-4 border-t space-y-3" style={{ borderColor: C.border }}>
          {mode === "manager" ? (
            <div className="pt-3">
              {composeOpen ? (
                <ShareComposer
                  draft={draft}
                  onChange={setDraft}
                  onSubmit={handleCreate}
                  onCancel={() => {
                    setComposeOpen(false);
                    setDraft(emptyDraft());
                  }}
                  submitting={submitting}
                  submitLabel="Share with team"
                />
              ) : (
                <GhostBtn
                  type="button"
                  onClick={() => setComposeOpen(true)}
                  className="w-full justify-center"
                >
                  <Plus size={14} />
                  New team update
                </GhostBtn>
              )}
            </div>
          ) : null}

          <div className="divide-y" style={{ borderColor: C.border }}>
            {loading ? (
              <div className="py-4 text-sm" style={{ color: C.subtle }}>
                Loading updates...
              </div>
            ) : items.length === 0 ? (
              <div className="py-4 text-sm" style={{ color: C.subtle }}>
                No team updates yet. Share the first one above.
              </div>
            ) : (
              items.map((item) => {
                const canManage = mode === "manager" && item.authorId === userId;
                if (editingId === item.id) {
                  return (
                    <div key={item.id} className="py-3">
                      <ShareComposer
                        draft={editDraft}
                        onChange={setEditDraft}
                        onSubmit={handleUpdate}
                        onCancel={() => setEditingId(null)}
                        submitting={submitting}
                        submitLabel="Save changes"
                      />
                    </div>
                  );
                }

                return (
                  <div key={item.id} className="py-2.5 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge tone={kindTone(item.kind)}>{teamShareKindLabel(item.kind)}</Badge>
                          <span className="text-sm font-semibold" style={{ color: C.navy }}>
                            {item.title}
                          </span>
                        </div>
                        {item.body?.trim() ? (
                          <p
                            className="text-xs mt-1 leading-snug line-clamp-3"
                            style={{ color: C.slate }}
                          >
                            {item.body}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.urlContext ? (
                          <a
                            href={item.urlContext}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold px-1.5 py-1"
                            style={{ color: C.primary }}
                          >
                            Open
                            <ExternalLink size={12} />
                          </a>
                        ) : null}
                        {canManage ? (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="p-1.5 rounded-md hover:bg-[var(--ev-muted)]"
                              aria-label="Edit update"
                              style={{ color: C.subtle }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(item)}
                              className="p-1.5 rounded-md hover:bg-[var(--ev-muted)]"
                              aria-label="Delete update"
                              style={{ color: C.subtle }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-[11px]" style={{ color: C.subtle }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {hasMore ? (
            <GhostBtn
              type="button"
              onClick={() => void loadPage(items.length, true)}
              disabled={loadingMore}
              className="w-full justify-center"
            >
              {loadingMore ? "Loading..." : "Load older updates"}
            </GhostBtn>
          ) : null}

          {mode === "engineer" && items.length > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold"
              style={{ color: C.subtle }}
            >
              <X size={12} />
              Collapse
            </button>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
