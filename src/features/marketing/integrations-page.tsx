import {
  ConnectOptions,
  DesktopDownload,
  StatusTag,
  WORK_TOOLS,
} from "@/features/connect/connect-options";
import { ToolBrandMark } from "@/features/marketing/brand-tool-icons";
import { ClosingCta, SectionLabel, SiteShell } from "@/features/marketing/site-shell";

export const IntegrationsPage = () => (
  <SiteShell>
    <div className="mx-auto max-w-[1180px] px-5 pb-28 pt-16 sm:px-6 sm:pt-24">
      <section className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <SectionLabel>Integrations</SectionLabel>
          <h1 className="site-display mt-4 max-w-[11ch] text-[3rem] sm:text-[4.5rem]">
            Save work where it happens.
          </h1>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-[var(--s-body)]">
            Save work in the web app today. We are updating the Chrome extension and building coding
            tools, work tools and a desktop app so your work can arrive as drafts.
          </p>
        </div>
        <ConnectOptions />
      </section>

      <section className="pt-24 sm:pt-32">
        <h2 className="site-display text-[2.5rem] sm:text-[3.5rem]">What each tool will send.</h2>
        <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-[var(--s-body)]">
          Automatic drafts are coming soon. You can already paste a link from any of these when you
          save.
        </p>
        <ul className="mt-12 grid gap-px overflow-hidden rounded-[14px] border border-[var(--s-line)] bg-[var(--s-line)] sm:grid-cols-2 lg:grid-cols-3">
          {WORK_TOOLS.map(({ name, saves }) => (
            <li key={name} className="flex items-start gap-4 bg-[var(--s-card)] p-6">
              <ToolBrandMark name={name} size={22} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-medium">{name}</h3>
                  <StatusTag />
                </div>
                <p className="mt-1 text-sm text-[var(--s-body)]">{saves}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="desktop" className="scroll-mt-16 pt-24 sm:pt-32">
        <div className="site-card grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="site-display text-[2.25rem] sm:text-[3rem]">Evitrace for desktop.</h2>
            <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--s-body)]">
              Save a win from anywhere on your computer, without opening the browser.
            </p>
          </div>
          <DesktopDownload />
        </div>
      </section>
    </div>
    <ClosingCta
      title="Start with this week."
      body="Save one thing you did. It takes a couple of minutes and it is free during the beta."
    />
  </SiteShell>
);
