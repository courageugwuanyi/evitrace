import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
  Trello,
  Figma,
  FileSpreadsheet,
  Presentation,
  GitBranch,
} from "lucide-react";
import {
  BitbucketBrandIcon,
  ConfluenceBrandIcon,
  GitHubBrandIcon,
  GitLabBrandIcon,
  JiraBrandIcon,
  NotionBrandIcon,
  PagerDutyBrandIcon,
  SlackBrandIcon,
  TeamsBrandIcon,
} from "@/features/marketing/brand-tool-icons";

/** Brand colours for inline styles. Values live in src/styles.css and switch with the theme. */
export const C = {
  bg: "var(--ev-bg)",
  card: "var(--ev-card)",
  border: "var(--ev-border)",
  borderStrong: "var(--ev-border-strong)",
  /** Links, selection, focus. Use `action` for filled buttons. */
  primary: "var(--ev-accent)",
  primarySoft: "var(--ev-accent-soft)",
  action: "var(--ev-action)",
  actionHover: "var(--ev-action-hover)",
  navy: "var(--ev-navy)",
  slate: "var(--ev-slate)",
  subtle: "var(--ev-subtle)",
  green: "var(--ev-green)",
  greenSoft: "var(--ev-green-soft)",
  amber: "var(--ev-amber)",
  amberSoft: "var(--ev-amber-soft)",
  red: "var(--ev-red)",
};

export { BrandLogo, BrandMark } from "@/components/brand-logo";

export function Card({
  children,
  className = "",
  style,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={`bg-card border rounded-xl shadow-[var(--ev-shadow)] ${className}`}
      style={{ borderColor: C.border, ...style }}
    >
      {children}
    </div>
  );
}

export function PrimaryBtn({
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-2 px-3 h-9 text-sm font-semibold text-[var(--ev-on-action)] rounded-lg transition-colors ${className}`}
      style={{ background: C.action }}
      onMouseEnter={(e) => (e.currentTarget.style.background = C.actionHover)}
      onMouseLeave={(e) => (e.currentTarget.style.background = C.action)}
    >
      {children}
    </button>
  );
}

// Emphasized but non-primary action: outlined in the brand color so it stands
// apart from the single filled PrimaryBtn on a screen (e.g. the global Capture
// button) without reading as a plain GhostBtn.
export function SecondaryBtn({
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-2 px-3 h-9 text-sm font-semibold rounded-lg border transition-colors ${className}`}
      style={{ color: C.primary, borderColor: C.primary, background: C.card }}
      onMouseEnter={(e) => (e.currentTarget.style.background = C.primarySoft)}
      onMouseLeave={(e) => (e.currentTarget.style.background = C.card)}
    >
      {children}
    </button>
  );
}

export function GhostBtn({
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center gap-2 px-3 h-9 text-sm font-medium rounded-lg transition-colors hover:bg-[var(--ev-muted)] ${className}`}
      style={{ color: C.slate }}
    >
      {children}
    </button>
  );
}

export function Pill({
  active,
  onClick,
  children,
  icon,
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-2.5 h-7 text-xs font-medium rounded-full border transition-all"
      style={{
        background: active ? C.primarySoft : "var(--ev-muted)",
        color: active ? C.primary : C.slate,
        borderColor: active ? C.primary : "transparent",
      }}
    >
      {icon}
      {children}
    </button>
  );
}

export function Badge({
  tone = "neutral",
  children,
  icon,
}: {
  tone?: "neutral" | "success" | "warning" | "info" | "danger";
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const map = {
    neutral: { bg: "var(--ev-muted)", fg: C.slate },
    success: { bg: C.greenSoft, fg: "var(--ev-green-ink)" },
    warning: { bg: C.amberSoft, fg: "var(--ev-amber-ink)" },
    info: { bg: C.primarySoft, fg: C.primary },
    danger: { bg: "var(--ev-red-soft)", fg: "var(--ev-red-ink)" },
  } as const;
  const s = map[tone];
  return (
    <span
      className="inline-flex items-center gap-1 px-2 h-6 text-[11px] font-semibold rounded-md whitespace-nowrap overflow-hidden text-ellipsis max-w-full"
      style={{ background: s.bg, color: s.fg }}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

export function SourceIcon({ source, size = 14 }: { source: string; size?: number }) {
  const s = source.toLowerCase();
  const cls = "shrink-0";
  if (s.includes("bitbucket"))
    return (
      <span className={cls} style={{ color: "#2684FF" }}>
        <BitbucketBrandIcon size={size} />
      </span>
    );
  if (s.includes("jira"))
    return (
      <span className={cls} style={{ color: "#2684FF" }}>
        <JiraBrandIcon size={size} />
      </span>
    );
  if (s.includes("github"))
    return (
      <span className={cls} style={{ color: C.navy }}>
        <GitHubBrandIcon size={size} />
      </span>
    );
  if (s.includes("gitlab"))
    return (
      <span className={cls} style={{ color: "#FC6D26" }}>
        <GitLabBrandIcon size={size} />
      </span>
    );
  if (s.includes("slack"))
    return (
      <span className={cls} style={{ color: "#E01E5A" }}>
        <SlackBrandIcon size={size} />
      </span>
    );
  if (s.includes("teams"))
    return (
      <span className={cls} style={{ color: "#6264A7" }}>
        <TeamsBrandIcon size={size} />
      </span>
    );
  if (s.includes("excel") || s.includes("sheet"))
    return <FileSpreadsheet size={size} className={cls} style={{ color: "#21A366" }} />;
  if (s.includes("powerpoint") || s.includes("slides"))
    return <Presentation size={size} className={cls} style={{ color: "#D24726" }} />;
  if (s.includes("confluence"))
    return (
      <span className={cls} style={{ color: "#2684FF" }}>
        <ConfluenceBrandIcon size={size} />
      </span>
    );
  if (s.includes("pagerduty") || s.includes("pager duty"))
    return (
      <span className={cls} style={{ color: "#06AC38" }}>
        <PagerDutyBrandIcon size={size} />
      </span>
    );
  if (s.includes("notion"))
    return (
      <span className={cls} style={{ color: C.navy }}>
        <NotionBrandIcon size={size} />
      </span>
    );
  if (s.includes("trello"))
    return <Trello size={size} className={cls} style={{ color: "#0079BF" }} />;
  if (s.includes("figma"))
    return <Figma size={size} className={cls} style={{ color: "#A259FF" }} />;
  if (s.includes("git"))
    return <GitBranch size={size} className={cls} style={{ color: C.slate }} />;
  if (s.includes("word") || s.includes("doc"))
    return <FileText size={size} className={cls} style={{ color: "#2B579A" }} />;
  return <FileText size={size} className={cls} style={{ color: C.slate }} />;
}

export function SourceChip({ source }: { source: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 h-6 text-[11px] font-semibold rounded-md whitespace-nowrap overflow-hidden text-ellipsis max-w-full"
      style={{ background: "var(--ev-muted)", color: C.slate }}
    >
      <SourceIcon source={source} size={12} />
      <span className="truncate">{source}</span>
    </span>
  );
}

export function Input({
  icon,
  className = "",
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { icon?: React.ReactNode }) {
  return (
    <div className="relative flex items-center">
      {icon && (
        <span className="absolute left-2.5 pointer-events-none" style={{ color: C.subtle }}>
          {icon}
        </span>
      )}
      <input
        {...rest}
        className={`h-9 ${icon ? "pl-8" : "pl-3"} pr-3 w-full text-sm rounded-lg border bg-[var(--ev-muted)] focus:bg-card outline-none transition-all focus:ring-2 ${className}`}
        style={{
          borderColor: C.border,
          color: C.navy,
        }}
        onFocus={(e) => {
          e.currentTarget.style.background = C.card;
          e.currentTarget.style.borderColor = C.primary;
          e.currentTarget.style.boxShadow = `0 0 0 1px ${C.primary}`;
        }}
        onBlur={(e) => {
          e.currentTarget.style.background = "var(--ev-muted)";
          e.currentTarget.style.borderColor = C.border;
          e.currentTarget.style.boxShadow = "none";
        }}
      />
    </div>
  );
}

export function PasswordInput({
  icon,
  className = "",
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { icon?: React.ReactNode }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      {icon && (
        <span className="absolute left-2.5 pointer-events-none" style={{ color: C.subtle }}>
          {icon}
        </span>
      )}
      <input
        {...rest}
        type={visible ? "text" : "password"}
        className={`h-9 ${icon ? "pl-8" : "pl-3"} pr-10 w-full text-sm rounded-lg border bg-[var(--ev-muted)] focus:bg-card outline-none transition-all focus:ring-2 ${className}`}
        style={{
          borderColor: C.border,
          color: C.navy,
        }}
        onFocus={(e) => {
          e.currentTarget.style.background = C.card;
          e.currentTarget.style.borderColor = C.primary;
          e.currentTarget.style.boxShadow = `0 0 0 1px ${C.primary}`;
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          e.currentTarget.style.background = "var(--ev-muted)";
          e.currentTarget.style.borderColor = C.border;
          e.currentTarget.style.boxShadow = "none";
          rest.onBlur?.(e);
        }}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        className="absolute right-2 p-1 rounded-md hover:bg-[var(--ev-muted-strong)] transition-colors"
        style={{ color: C.subtle }}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        tabIndex={0}
      >
        {visible ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
}

export function Select({
  icon,
  children,
  className = "",
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { icon?: React.ReactNode }) {
  return (
    <div className="relative flex items-center w-full min-w-0 max-w-full">
      {icon && (
        <span className="absolute left-2.5 pointer-events-none" style={{ color: C.subtle }}>
          {icon}
        </span>
      )}
      <select
        {...rest}
        className={`h-9 w-full min-w-0 max-w-full ${icon ? "pl-8" : "pl-3"} pr-8 text-sm rounded-lg border bg-[var(--ev-muted)] hover:bg-card outline-none appearance-none cursor-pointer transition-all truncate ${className}`}
        style={{ borderColor: C.border, color: C.navy }}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        className="absolute right-2.5 pointer-events-none shrink-0"
        style={{ color: C.subtle }}
      />
    </div>
  );
}

export function Dropdown({
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  return (
    <div ref={ref} className="relative w-full max-w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="w-full max-w-full min-w-0 h-auto py-2 pl-3 pr-8 text-sm rounded-lg border bg-[var(--ev-muted)] hover:bg-card outline-none focus:ring-2 text-left whitespace-normal break-words leading-snug transition-all disabled:opacity-50"
        style={{ borderColor: C.border, color: C.navy }}
      >
        {value || placeholder}
      </button>
      <ChevronDown
        size={14}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: C.subtle }}
      />
      {open && (
        <div
          className="absolute z-20 mt-1 w-full max-w-full rounded-lg border bg-card shadow-lg overflow-y-auto max-h-60"
          style={{ borderColor: C.border }}
        >
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left text-sm whitespace-normal break-words leading-snug hover:bg-[var(--ev-muted)]"
              style={{ color: C.navy }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Field({
  label,
  children,
  required,
  optional,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: string;
}) {
  return (
    <label className="block w-full min-w-0 max-w-full">
      <div className="flex items-baseline justify-between mb-1.5 gap-2 min-w-0">
        <div className="text-xs font-semibold truncate" style={{ color: C.slate }}>
          {label}
          {required && (
            <span className="ml-0.5" style={{ color: "var(--ev-red)" }}>
              *
            </span>
          )}
        </div>
        {optional && (
          <span className="text-[10px] tracking-wide shrink-0" style={{ color: C.subtle }}>
            (optional)
          </span>
        )}
      </div>
      {children}
      {hint && (
        <div className="text-[11px] mt-1" style={{ color: C.subtle }}>
          {hint}
        </div>
      )}
    </label>
  );
}
