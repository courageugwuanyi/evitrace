import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Edit2,
  ExternalLink,
  Link as LinkIcon,
  Loader2,
  Pin,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatUtcToLocal } from "@/lib/datetime";
import { C, Card, Field, GhostBtn, PrimaryBtn } from "@/features/home/shared/ui-kit";
import { ListPager } from "@/components/ui/list-pager";
import { usePagination } from "@/hooks/use-pagination";
import { firstUrlInText, resolveEmbeddableMedia } from "@/features/home/shared/text-utils";
import {
  defaultDisplayModeForUrl,
  normalizeKnowledgeReferenceLinks,
  type KnowledgeHubItem,
  type KnowledgeLinkDisplayMode,
  type KnowledgeReferenceLink,
} from "@/features/home/knowledge/knowledge";

function Backdrop({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: "var(--ev-overlay)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
    >
      {children}
    </motion.div>
  );
}

function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full min-h-[150px] resize-y rounded-lg border bg-[var(--ev-muted)] p-3 text-sm leading-relaxed outline-none transition-all focus:bg-card focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 ${className ?? ""}`}
      style={{ borderColor: C.border, color: C.navy, overflowWrap: "anywhere" }}
    />
  );
}

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
      <div className="min-w-0">
        <div className="text-sm font-bold" style={{ color: C.navy }}>
          {title}
        </div>
        {sub && (
          <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

const truncateLabel = (value: string, max = 36): string =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

const formatReferenceLinkLabel = (url: string): string => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/$/, "");
    const label = `${host}${path}${parsed.search ? "…" : ""}`;
    return label.length > 48 ? `${label.slice(0, 45)}…` : label;
  } catch {
    return truncateLabel(url, 48);
  }
};

function DisplayModeToggle({
  value,
  onChange,
  ariaLabel,
  size = "md",
}: {
  value: KnowledgeLinkDisplayMode;
  onChange: (mode: KnowledgeLinkDisplayMode) => void;
  ariaLabel: string;
  size?: "sm" | "md";
}) {
  const heightClass = size === "sm" ? "h-7 text-[11px] px-2.5" : "h-9 text-xs px-3";
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-lg border overflow-hidden shrink-0"
      style={{ borderColor: C.border }}
    >
      {(
        [
          { mode: "embed", label: "Embed" },
          { mode: "link", label: "Link" },
        ] as const
      ).map(({ mode, label }, index) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`${heightClass} font-semibold transition-colors ${
              index > 0 ? "border-l" : ""
            }`}
            style={{
              borderColor: C.border,
              background: active ? C.primarySoft : C.card,
              color: active ? C.primary : C.slate,
            }}
            aria-pressed={active}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

const mergeCardReferenceLinks = (item: KnowledgeHubItem): KnowledgeReferenceLink[] => {
  const fallbackUrl = firstUrlInText(`${item.challenge} ${item.lesson}`);
  const fallbackLinks = fallbackUrl
    ? [{ url: fallbackUrl, displayMode: defaultDisplayModeForUrl(fallbackUrl) }]
    : [];
  const byUrl = new Map<string, KnowledgeReferenceLink>();
  for (const link of [...(item.referenceLinks ?? []), ...fallbackLinks]) {
    if (!byUrl.has(link.url)) byUrl.set(link.url, link);
  }
  return Array.from(byUrl.values());
};

export function KnowledgeHubView({
  items,
  pinnedKnowledgeIds,
  focusedItemId,
  onTogglePin,
  onEdit,
  onDelete,
}: {
  items: KnowledgeHubItem[];
  pinnedKnowledgeIds: Set<string>;
  focusedItemId: string | null;
  onTogglePin: (item: KnowledgeHubItem) => void;
  onEdit: (item: KnowledgeHubItem) => void;
  onDelete: (item: KnowledgeHubItem) => void;
}) {
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const pagination = usePagination(items, { initialPageSize: 10 });

  useEffect(() => {
    if (!focusedItemId) return;
    const isOnCurrentPage = pagination.pageItems.some((item) => item.id === focusedItemId);
    if (!isOnCurrentPage) {
      pagination.jumpToItem((item) => item.id === focusedItemId);
      return;
    }
    const target = document.getElementById(`knowledge-card-${focusedItemId}`);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedItemId(focusedItemId);
    const timer = window.setTimeout(() => {
      setHighlightedItemId((current) => (current === focusedItemId ? null : current));
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [focusedItemId, pagination.pageItems, pagination.jumpToItem]);

  return (
    <Card className="p-5">
      <SectionHeader
        title="Knowledge Hub"
        sub="Capture and revisit technical insights, architecture notes, and personal engineering learnings."
      />
      {items.length === 0 ? (
        <div
          className="mt-4 rounded-lg border border-dashed px-4 py-6 text-sm"
          style={{ borderColor: C.border, color: C.subtle }}
        >
          No lessons saved yet. Choose Capture Evidence, then Lesson learned, to add your first one.
        </div>
      ) : (
        <div className="mt-4 columns-1 xl:columns-2 gap-4">
          {pagination.pageItems.map((item) => {
            const allReferenceLinks = mergeCardReferenceLinks(item);
            const linkOnly = allReferenceLinks.filter((link) => link.displayMode === "link");
            const embedLinks = allReferenceLinks.filter((link) => link.displayMode === "embed");
            const embeds = embedLinks
              .map((link) => {
                const media = resolveEmbeddableMedia(link.url);
                return media ? { url: link.url, media } : null;
              })
              .filter(
                (
                  entry,
                ): entry is {
                  url: string;
                  media: NonNullable<ReturnType<typeof resolveEmbeddableMedia>>;
                } => Boolean(entry),
              );
            const failedEmbeds = embedLinks.filter((link) => !resolveEmbeddableMedia(link.url));

            return (
              <div
                key={item.id}
                id={`knowledge-card-${item.id}`}
                className={`mb-4 break-inside-avoid inline-block w-full min-w-0 rounded-xl border p-4 space-y-3 overflow-hidden transition-colors ${
                  highlightedItemId === item.id
                    ? "ring-2 ring-indigo-300 border-indigo-300 bg-indigo-50/20"
                    : ""
                }`}
                style={{
                  borderColor: highlightedItemId === item.id ? "var(--ev-accent-line)" : C.border,
                  background: C.card,
                }}
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePin(item)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        pinnedKnowledgeIds.has(item.id)
                          ? "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                          : "hover:bg-[var(--ev-accent-soft)]"
                      }`}
                      style={
                        pinnedKnowledgeIds.has(item.id)
                          ? undefined
                          : { color: C.primary, borderColor: "var(--ev-accent-line)" }
                      }
                    >
                      <Pin size={12} />
                      {pinnedKnowledgeIds.has(item.id) ? "Pinned" : "Pin"}
                    </button>
                    <span
                      className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold border"
                      style={{
                        background: "var(--ev-accent-soft)",
                        color: "var(--ev-accent)",
                        borderColor: "var(--ev-accent-line)",
                      }}
                    >
                      Knowledge
                    </span>
                    {item.isSample && (
                      <span
                        className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold border"
                        style={{
                          background: "var(--ev-muted)",
                          color: C.subtle,
                          borderColor: C.border,
                        }}
                      >
                        Sample
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold hover:bg-[var(--ev-accent-soft)]"
                      style={{ color: C.primary, borderColor: "var(--ev-accent-line)" }}
                    >
                      <Edit2 size={12} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold hover:bg-[var(--ev-red-soft)]"
                      style={{ color: C.red, borderColor: "var(--ev-red-line)" }}
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-sm font-semibold break-words whitespace-pre-wrap [overflow-wrap:break-word]"
                      style={{ color: C.navy }}
                    >
                      {item.challenge || "Knowledge log"}
                    </div>
                    <div className="text-[11px] mt-1" style={{ color: C.subtle }}>
                      Logged on{" "}
                      {formatUtcToLocal(item.createdAt, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>
                </div>
                <div
                  className="min-w-0 text-sm leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:break-word]"
                  style={{ color: C.slate }}
                >
                  {item.lesson || "No lesson text provided."}
                </div>
                {(linkOnly.length > 0 || failedEmbeds.length > 0) && (
                  <div className="flex flex-wrap gap-2 min-w-0">
                    {[...linkOnly, ...failedEmbeds].map((link) => (
                      <a
                        key={`${item.id}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold break-words whitespace-pre-wrap [overflow-wrap:break-word]"
                        style={{
                          color: "var(--ev-green-ink)",
                          borderColor: "var(--ev-green-line)",
                          background: "var(--ev-green-soft)",
                        }}
                      >
                        Reference
                        <ExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                )}
                {embeds.length > 0 && (
                  <div className="space-y-2">
                    {embeds.map(({ url, media }) => (
                      <div
                        key={`${item.id}-${url}`}
                        className="rounded-lg overflow-hidden border"
                        style={{ borderColor: C.border, background: "var(--ev-muted)" }}
                      >
                        <iframe
                          title={`Knowledge embed ${item.id}-${media.kind}`}
                          src={media.embedUrl}
                          loading="lazy"
                          className="w-full aspect-video"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <ListPager
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        onPageChange={pagination.setPage}
        className="mt-4 -mx-5 -mb-5"
      />
    </Card>
  );
}

export function KnowledgeEditorModal({
  item,
  isSaving,
  onClose,
  onSave,
}: {
  item: KnowledgeHubItem;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (payload: {
    challenge: string;
    lesson: string;
    referenceLinks: KnowledgeReferenceLink[];
  }) => void;
}) {
  const [challenge, setChallenge] = useState(item.challenge ?? "");
  const [lesson, setLesson] = useState(item.lesson ?? "");
  const [referenceInput, setReferenceInput] = useState("");
  const [referenceLinks, setReferenceLinks] = useState<KnowledgeReferenceLink[]>(
    normalizeKnowledgeReferenceLinks(item.referenceLinks ?? []),
  );
  const [pendingDisplayMode, setPendingDisplayMode] = useState<KnowledgeLinkDisplayMode>("embed");
  const referenceInputValid = !referenceInput || /^https?:\/\/\S+\.\S+/i.test(referenceInput);

  useEffect(() => {
    setChallenge(item.challenge ?? "");
    setLesson(item.lesson ?? "");
    setReferenceInput("");
    setReferenceLinks(normalizeKnowledgeReferenceLinks(item.referenceLinks ?? []));
    setPendingDisplayMode("embed");
  }, [item.id, item.challenge, item.lesson, item.referenceLinks]);

  useEffect(() => {
    const trimmed = referenceInput.trim();
    if (!trimmed || !/^https?:\/\/\S+\.\S+/i.test(trimmed)) return;
    setPendingDisplayMode(defaultDisplayModeForUrl(trimmed));
  }, [referenceInput]);

  const addReferenceLink = () => {
    const trimmed = referenceInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/\S+\.\S+/i.test(trimmed)) {
      toast.error("Enter a valid URL starting with http:// or https://");
      return;
    }
    setReferenceLinks((previous) => {
      const without = previous.filter((link) => link.url !== trimmed);
      return [...without, { url: trimmed, displayMode: pendingDisplayMode }];
    });
    setReferenceInput("");
    setPendingDisplayMode("embed");
  };

  const removeReferenceLink = (linkToRemove: string) => {
    setReferenceLinks((previous) => previous.filter((link) => link.url !== linkToRemove));
  };

  const setLinkDisplayMode = (url: string, displayMode: KnowledgeLinkDisplayMode) => {
    setReferenceLinks((previous) =>
      previous.map((link) => (link.url === url ? { ...link, displayMode } : link)),
    );
  };

  return (
    <Backdrop onClose={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.18 }}
        className="bg-card rounded-2xl shadow-2xl w-full max-w-3xl border"
        style={{ borderColor: C.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="p-5 border-b flex items-center justify-between"
          style={{ borderColor: C.border }}
        >
          <div>
            <div className="text-xs font-semibold " style={{ color: C.subtle }}>
              Knowledge Hub
            </div>
            <div className="text-lg font-bold mt-0.5" style={{ color: C.navy }}>
              Edit knowledge log
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--ev-muted)]"
            style={{ color: C.slate }}
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <Field label="Core Activity / Challenge" required>
            <Textarea
              autoFocus
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
              placeholder="What challenge did you run into?"
              rows={7}
            />
          </Field>
          <Field label="Solution / Lesson Learned" required>
            <Textarea
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
              placeholder="What did you learn that you'll reuse?"
              rows={9}
            />
          </Field>
          <Field label="External Reference Links" optional>
            <div className="space-y-2">
              <div
                className="flex flex-col gap-2 rounded-lg border bg-card p-2 sm:flex-row sm:items-stretch"
                style={{ borderColor: C.border }}
              >
                <div className="relative min-w-0 flex-1">
                  <span
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: C.subtle }}
                  >
                    <LinkIcon size={13} />
                  </span>
                  <input
                    value={referenceInput}
                    onChange={(e) => setReferenceInput(e.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addReferenceLink();
                      }
                    }}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="h-9 w-full rounded-lg border pl-8 pr-3 text-sm bg-[var(--ev-muted)] outline-none transition-all focus:bg-card focus:border-[var(--ev-accent)] focus:shadow-[0_0_0_1px_var(--ev-accent)]"
                    style={{ borderColor: C.border, color: C.navy }}
                    aria-label="External reference URL"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <DisplayModeToggle
                    value={pendingDisplayMode}
                    onChange={setPendingDisplayMode}
                    ariaLabel="Display mode for new link"
                  />
                  <button
                    type="button"
                    onClick={addReferenceLink}
                    disabled={!referenceInput.trim() || !referenceInputValid}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed enabled:hover:bg-[var(--ev-accent-soft)]"
                    style={{
                      borderColor: C.border,
                      color: C.primary,
                      background: "var(--ev-muted)",
                    }}
                  >
                    <Plus size={12} />
                    Add link
                  </button>
                </div>
              </div>

              {!referenceInputValid && (
                <div className="text-[11px]" style={{ color: C.red }}>
                  Enter a valid URL starting with http:// or https://
                </div>
              )}

              {referenceLinks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-semibold" style={{ color: C.subtle }}>
                      Added references
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: C.subtle }}>
                      {referenceLinks.length} added
                    </div>
                  </div>
                  {referenceLinks.map((link) => (
                    <div
                      key={link.url}
                      className="flex flex-wrap items-center gap-2 rounded-lg border bg-[var(--ev-bg)] px-2.5 py-2"
                      style={{ borderColor: C.border }}
                    >
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-[12px] font-semibold hover:underline"
                        style={{ color: C.primary }}
                        title={link.url}
                      >
                        <ExternalLink size={12} className="shrink-0" />
                        <span className="truncate">{formatReferenceLinkLabel(link.url)}</span>
                      </a>
                      <DisplayModeToggle
                        value={link.displayMode}
                        onChange={(mode) => setLinkDisplayMode(link.url, mode)}
                        ariaLabel={`Display mode for ${link.url}`}
                        size="sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeReferenceLink(link.url)}
                        className="rounded-md border p-1.5 shrink-0 hover:bg-[var(--ev-red-soft)]"
                        style={{ borderColor: C.border, color: C.red }}
                        aria-label={`Remove reference link ${link.url}`}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Field>
        </div>
        <div
          className="p-4 border-t flex items-center justify-end gap-2"
          style={{ borderColor: C.border }}
        >
          <GhostBtn type="button" onClick={onClose}>
            Cancel
          </GhostBtn>
          <PrimaryBtn
            type="button"
            disabled={isSaving || !challenge.trim() || !lesson.trim() || !referenceInputValid}
            onClick={() =>
              onSave({
                challenge,
                lesson,
                referenceLinks,
              })
            }
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={14} />
                Save Changes
              </>
            )}
          </PrimaryBtn>
        </div>
      </motion.div>
    </Backdrop>
  );
}
