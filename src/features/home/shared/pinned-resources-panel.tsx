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
    <Card className="mb-6 overflow-visible">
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
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-[#F4F5F7] cursor-pointer"
              style={{ borderColor: C.border, color: C.slate }}
              aria-expanded={isQuickAddOpen}
              aria-label="Pin a link to this workspace"
            >
              <Plus size={15} />
              Pin a link
            </button>

            {isQuickAddOpen && (
              <div
                ref={quickAddPopoverRef}
                className="absolute right-0 top-11 z-50 w-72 space-y-3 rounded-xl border bg-white p-3.5 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150"
                style={{ borderColor: C.border }}
              >
                <div>
                  <div className="text-sm font-semibold" style={{ color: C.navy }}>
                    Pin a link
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: C.subtle }}>
                    Add a URL your team should find quickly from the dashboard.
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
                  className="h-9 w-full rounded-md border bg-slate-50 px-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0052CC] focus:bg-white"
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
                  className="h-9 w-full rounded-md border bg-slate-50 px-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0052CC] focus:bg-white"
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
                    className="h-8 rounded-md px-3 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    style={{ background: C.primary }}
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
              style={{ borderColor: C.border, background: "#F7F8F9" }}
            >
              <p className="text-sm font-medium" style={{ color: C.navy }}>
                Nothing pinned yet
              </p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: C.subtle }}>
                Pin important objectives, evidence, or knowledge cards from those views, or use
                &ldquo;Pin a link&rdquo; for any external URL the team needs often.
              </p>
            </div>
          ) : (
            <ul className="flex flex-wrap gap-2.5">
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
                      className="group inline-flex max-w-full cursor-pointer items-center gap-2.5 rounded-lg border bg-white py-2 pl-2.5 pr-2 shadow-sm transition-all hover:border-[#0052CC]/70 hover:bg-[#F4F5F7]"
                      style={{ borderColor: C.border }}
                      title={pin.title}
                    >
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                        style={{ background: "#F4F5F7" }}
                      >
                        <Icon size={15} className={meta.iconClassName} />
                      </div>
                      <div className="min-w-0 py-0.5">
                        <div
                          className="max-w-[220px] truncate text-sm font-semibold sm:max-w-[280px]"
                          style={{ color: C.navy }}
                        >
                          {pin.title}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium" style={{ color: C.subtle }}>
                          {meta.label}
                          {pin.isSample ? " · Sample" : ""}
                        </div>
                      </div>
                      {!pin.isSample && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onUnpin(pin.id);
                          }}
                          className="ml-0.5 rounded-md p-1.5 text-slate-400 opacity-70 transition-colors hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 cursor-pointer"
                          aria-label={`Unpin ${pin.title}`}
                          title="Unpin from workspace"
                        >
                          <X size={14} />
                        </button>
                      )}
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
