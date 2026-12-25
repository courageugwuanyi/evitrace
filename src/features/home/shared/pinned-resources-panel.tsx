import React from "react";
import { FileText, Link as LinkIcon, Pin, Plus, Target, X } from "lucide-react";
import { C, Card } from "@/features/home/shared/ui-kit";
import type { PinnedResourceRow } from "@/features/home/shared/pinned-resource-samples";

export type PinnedResourceTypeMeta = {
  label: string;
  Icon: typeof Target;
  iconClassName: string;
};

export const getPinnedResourceTypeMeta = (
  resourceType: PinnedResourceRow["resource_type"],
): PinnedResourceTypeMeta => {
  if (resourceType === "evidence") {
    return {
      label: "Evidence",
      Icon: FileText,
      iconClassName: "text-blue-600",
    };
  }
  if (resourceType === "objective") {
    return {
      label: "Objective",
      Icon: Target,
      iconClassName: "text-emerald-600",
    };
  }
  return {
    label: "Link",
    Icon: LinkIcon,
    iconClassName: "text-slate-500",
  };
};

type PinnedResourcesPanelProps = {
  pins: PinnedResourceRow[];
  isQuickAddOpen: boolean;
  newTitle: string;
  newUrl: string;
  isSubmitting: boolean;
  quickAddTriggerRef: React.RefObject<HTMLButtonElement | null>;
  quickAddPopoverRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (pin: PinnedResourceRow) => void;
  onUnpin: (pinId: string) => void;
  onToggleQuickAdd: () => void;
  onCloseQuickAdd: () => void;
  onTitleChange: (value: string) => void;
  onUrlChange: (value: string) => void;
  onSubmitQuickAdd: () => void;
};

export function PinnedResourcesPanel({
  pins,
  isQuickAddOpen,
  newTitle,
  newUrl,
  isSubmitting,
  quickAddTriggerRef,
  quickAddPopoverRef,
  onSelect,
  onUnpin,
  onToggleQuickAdd,
  onCloseQuickAdd,
  onTitleChange,
  onUrlChange,
  onSubmitQuickAdd,
}: PinnedResourcesPanelProps) {
  const hasPins = pins.length > 0;

  return (
    <Card className="overflow-visible">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{ background: C.primarySoft, color: C.primary }}
              aria-hidden
            >
              <Pin size={16} className="rotate-45" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold" style={{ color: C.navy }}>
                Pinned resources
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: C.subtle }}>
                Keep key objectives, evidence, and links one click away for everyone in this
                workspace.
              </p>
            </div>
          </div>

          <div className="relative shrink-0 self-start">
            <button
              ref={quickAddTriggerRef}
              type="button"
              onClick={onToggleQuickAdd}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-[var(--ev-muted)] cursor-pointer"
              style={{ borderColor: C.border, color: C.slate }}
              aria-expanded={isQuickAddOpen}
              aria-label="Pin a resource to this workspace"
            >
              <Plus size={15} />
              Pin a resource
            </button>

            {isQuickAddOpen && (
              <div
                ref={quickAddPopoverRef}
                className="absolute right-0 top-11 z-50 w-72 space-y-3 rounded-xl border bg-card p-3.5 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150"
                style={{ borderColor: C.border }}
              >
                <div>
                  <div className="text-sm font-semibold" style={{ color: C.navy }}>
                    Pin a resource
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: C.subtle }}>
                    Add a named resource with a URL your team can open from the dashboard.
                  </p>
                </div>
                <input
                  value={newTitle}
                  onChange={(event) => onTitleChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    onSubmitQuickAdd();
                  }}
                  placeholder="Label"
                  className="h-9 w-full rounded-md border bg-slate-50 px-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[var(--ev-accent)] focus:bg-card"
                  style={{ borderColor: C.border }}
                />
                <input
                  value={newUrl}
                  onChange={(event) => onUrlChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    onSubmitQuickAdd();
                  }}
                  placeholder="https://..."
                  className="h-9 w-full rounded-md border bg-slate-50 px-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[var(--ev-accent)] focus:bg-card"
                  style={{ borderColor: C.border }}
                />
                <div className="flex justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={onCloseQuickAdd}
                    className="h-8 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onSubmitQuickAdd}
                    disabled={isSubmitting}
                    className="h-8 rounded-md px-3 text-xs font-medium text-[var(--ev-on-action)] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    style={{ background: C.action }}
                  >
                    {isSubmitting ? "Pinning..." : "Pin to workspace"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          {!hasPins ? (
            <div
              className="rounded-lg border border-dashed px-4 py-5 text-center sm:text-left"
              style={{ borderColor: C.border, background: "var(--ev-bg)" }}
            >
              <p className="text-sm font-medium" style={{ color: C.navy }}>
                Nothing pinned yet
              </p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: C.subtle }}>
                Pin important objectives, evidence, or knowledge cards from those views, or use
                &ldquo;Pin a resource&rdquo; for anything else the team needs often.
              </p>
            </div>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {pins.map((pin) => {
                const meta = getPinnedResourceTypeMeta(pin.resource_type);
                const Icon = meta.Icon;
                return (
                  <li key={pin.id} className="min-w-0 max-w-full">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelect(pin)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelect(pin);
                        }
                      }}
                      className="group inline-flex max-w-full cursor-pointer items-center gap-2 rounded-md border bg-card py-1.5 pl-2 pr-1.5 transition-colors hover:border-[var(--ev-accent)]/70 hover:bg-[var(--ev-muted)]"
                      style={{ borderColor: C.border }}
                      title={`${pin.title}${pin.isSample ? " (Sample)" : ""} · ${meta.label}`}
                    >
                      <div
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                        style={{ background: "var(--ev-muted)" }}
                      >
                        <Icon size={13} className={meta.iconClassName} />
                      </div>
                      <div className="min-w-0">
                        <div
                          className="max-w-[180px] truncate text-xs font-semibold sm:max-w-[220px]"
                          style={{ color: C.navy }}
                        >
                          {pin.title}
                        </div>
                        <div
                          className="text-[10px] font-medium leading-tight"
                          style={{ color: C.subtle }}
                        >
                          {meta.label}
                          {pin.isSample ? " · Sample" : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onUnpin(pin.id);
                        }}
                        className="rounded-md p-1 text-slate-400 opacity-70 transition-colors hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 cursor-pointer"
                        aria-label={`Unpin ${pin.title}`}
                        title="Unpin from workspace"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
