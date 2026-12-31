import { useId, useState } from "react";
import {
  AppleLogo,
  ArrowUpRight,
  CaretDown,
  Code,
  Desktop,
  LinuxLogo,
  PlugsConnected,
  PuzzlePiece,
  WindowsLogo,
  type Icon,
} from "@phosphor-icons/react";
import { ToolBrandMark, type ToolBrandName } from "@/features/marketing/brand-tool-icons";

export const EXTENSION_URL =
  "https://chromewebstore.google.com/detail/evitrace/gfkngeckhhknpdmnllbjealhhnmgodmj";

export const WORK_TOOLS: Array<{ name: ToolBrandName; saves: string }> = [
  { name: "GitHub", saves: "Merged pull requests and reviews" },
  { name: "GitLab", saves: "Merged changes and reviews" },
  { name: "Bitbucket", saves: "Merged pull requests and reviews" },
  { name: "Jira", saves: "Tickets you finish" },
  { name: "Slack", saves: "Messages you mark as wins" },
  { name: "Teams", saves: "Messages you mark as wins" },
  { name: "Confluence", saves: "Pages you write" },
  { name: "Notion", saves: "Pages you write" },
  { name: "PagerDuty", saves: "Incidents you handle" },
];

const CODING_TOOLS = ["Claude Code", "Cursor", "Codex", "Others"] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ev-navy)]";

export const StatusTag = ({ ready = false }: { ready?: boolean }) => (
  <span
    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs ${
      ready ? "text-[var(--ev-navy)]" : "text-[var(--ev-subtle)]"
    }`}
  >
    <span
      aria-hidden
      className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-[var(--ev-green)]" : "bg-[var(--ev-border-strong)]"}`}
    />
    {ready ? "Available" : "Coming soon"}
  </span>
);

const PLATFORMS: Array<{ name: string; icon: Icon }> = [
  { name: "Mac", icon: AppleLogo },
  { name: "Windows", icon: WindowsLogo },
  { name: "Linux", icon: LinuxLogo },
];

export const DesktopDownload = () => {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map(({ name, icon: PlatformIcon }) => (
          <button
            key={name}
            type="button"
            onClick={() => setPicked(name)}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--ev-border)] bg-[var(--ev-muted)] px-4 text-sm font-medium text-[var(--ev-navy)] transition-colors hover:border-[var(--ev-border-strong)] ${focusRing}`}
          >
            <PlatformIcon size={17} weight="fill" />
            Download for {name}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-5 text-sm text-[var(--ev-slate)]">
        {picked && `Coming soon. The ${picked} app is not ready to download yet.`}
      </p>
    </div>
  );
};

const CodingTools = () => {
  const [tool, setTool] = useState<(typeof CODING_TOOLS)[number]>("Claude Code");
  const name = tool === "Others" ? "your coding tool" : tool;
  return (
    <div>
      <div
        role="group"
        aria-label="Coding tool"
        className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-lg bg-[var(--ev-muted)] p-0.5"
      >
        {CODING_TOOLS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={tool === item}
            onClick={() => setTool(item)}
            className={`h-8 shrink-0 rounded-md px-3 text-[13px] font-medium transition-colors ${focusRing} ${
              tool === item
                ? "bg-[var(--ev-card)] text-[var(--ev-navy)] shadow-sm"
                : "text-[var(--ev-subtle)] hover:text-[var(--ev-navy)]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[var(--ev-slate)]">
        Connect {name} once. When you finish something worth keeping, a draft will land in your
        inbox. Nothing is saved until you approve it.
      </p>
    </div>
  );
};

const OPTIONS: Array<{
  id: string;
  title: string;
  body: string;
  icon: Icon;
  ready?: boolean;
  detail: React.ReactNode;
}> = [
  {
    id: "browser",
    title: "Browser extension",
    body: "Save the page you are on",
    icon: PuzzlePiece,
    ready: true,
    detail: (
      <div>
        <p className="text-sm leading-relaxed text-[var(--ev-slate)]">
          Capture evidence and technical lessons from any tab. The link is filled in for you, and
          everything syncs with your Evitrace account automatically.
        </p>
        <a
          href={EXTENSION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--ev-action)] px-4 text-sm font-medium text-[var(--ev-on-action)] transition-opacity hover:opacity-90 ${focusRing}`}
        >
          Install from Chrome Web Store
          <ArrowUpRight size={15} />
        </a>
      </div>
    ),
  },
  {
    id: "coding",
    title: "AI coding tools",
    body: "Claude Code, Cursor, Codex and others",
    icon: Code,
    detail: <CodingTools />,
  },
  {
    id: "work",
    title: "Work tools",
    body: "GitHub, Jira, Slack and more",
    icon: PlugsConnected,
    detail: (
      <>
        <p className="text-sm leading-relaxed text-[var(--ev-slate)]">
          Finished work will arrive as drafts for you to approve. Until then, paste a link from any
          of these tools when you save.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {WORK_TOOLS.map(({ name }) => (
            <li
              key={name}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--ev-border)] px-2.5 text-[13px] text-[var(--ev-slate)]"
            >
              <ToolBrandMark name={name} size={14} />
              {name}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: "desktop",
    title: "Desktop app",
    body: "Save work without opening the browser",
    icon: Desktop,
    detail: <DesktopDownload />,
  },
];

/** Shared by the public site and the app, so both always show the same status for each option. */
export const ConnectOptions = () => {
  const [open, setOpen] = useState<string | null>("browser");
  const baseId = useId();
  return (
    <div className="space-y-2.5">
      {OPTIONS.map(({ id, title, body, icon: OptionIcon, ready, detail }) => {
        const isOpen = open === id;
        const panelId = `${baseId}-${id}`;
        return (
          <div
            key={id}
            className={`rounded-xl border bg-[var(--ev-card)] transition-colors ${
              isOpen
                ? "border-[var(--ev-border-strong)]"
                : "border-[var(--ev-border)] hover:border-[var(--ev-border-strong)]"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : id)}
              className={`flex w-full items-center gap-3.5 rounded-xl p-4 text-left ${focusRing}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ev-muted)] text-[var(--ev-navy)]">
                <OptionIcon size={20} weight={isOpen ? "fill" : "regular"} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-[var(--ev-navy)]">{title}</span>
                <span className="mt-0.5 block text-[13px] text-[var(--ev-subtle)]">{body}</span>
              </span>
              <StatusTag ready={ready} />
              <CaretDown
                size={14}
                aria-hidden
                className={`shrink-0 text-[var(--ev-subtle)] transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
            <div
              id={panelId}
              className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden" inert={!isOpen}>
                <div className="border-t border-[var(--ev-border)] p-4 sm:p-5">{detail}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
