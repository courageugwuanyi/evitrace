import { useId, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type TabItem<T extends string> = {
  id: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
};

type SegmentedTabsProps<T extends string> = {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (next: T) => void;
  label: string;
  variant?: "pill" | "underline";
  className?: string;
};

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  variant = "pill",
  className = "",
}: SegmentedTabsProps<T>) {
  const indicatorId = useId();
  const reduceMotion = useReducedMotion();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const underline = variant === "underline";

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onChange(items[target].id);
    refs.current[target]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`${
        underline
          ? "flex gap-6 overflow-x-auto border-b"
          : "inline-flex max-w-full shrink-0 gap-0.5 self-start overflow-x-auto rounded-[10px] bg-muted p-1"
      } ${className}`}
    >
      {items.map((item, index) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`relative inline-flex items-center gap-2 whitespace-nowrap font-semibold transition-colors ${
              underline ? "h-12 text-sm" : "h-8 rounded-[7px] px-3 text-[13px]"
            } ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {active ? (
              <motion.span
                layoutId={indicatorId}
                aria-hidden
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42 }
                }
                className={
                  underline
                    ? "absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--ev-accent)]"
                    : "absolute inset-0 rounded-[7px] bg-card shadow-sm ring-1 ring-[var(--ev-border)]"
                }
              />
            ) : null}
            <span className="relative inline-flex items-center gap-2">
              {item.icon ? (
                <span className={active ? "text-[var(--ev-accent)]" : undefined}>{item.icon}</span>
              ) : null}
              {item.label}
              {item.count !== undefined ? (
                <span
                  className={`min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 tabular-nums ${
                    active
                      ? "bg-[var(--ev-accent-soft)] text-[var(--ev-accent)]"
                      : "bg-[var(--ev-muted-strong)]"
                  }`}
                >
                  {item.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
