import React, { useEffect, useState } from "react";
import type { IntegrationPrefs } from "@/lib/api/mappers";
import { useSaveIntegrations, useSettingsQuery } from "@/lib/api/settings";
import { useAuth } from "@/lib/auth";
import { SettingRow, Toggle } from "@/features/home/settings/settings-ui";
import { C, Card } from "@/features/home/shared/ui-kit";
import {
  BitbucketBrandIcon,
  ConfluenceBrandIcon,
  GitHubBrandIcon,
  JiraBrandIcon,
  NotionBrandIcon,
  SlackBrandIcon,
  TeamsBrandIcon,
} from "@/features/marketing/brand-tool-icons";

function IntegrationRow({
  icon,
  iconBg,
  iconColor,
  title,
  desc,
  on,
  onChange,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  desc: string;
  on: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between py-3 border-b last:border-b-0"
      style={{ borderColor: C.border }}
    >
      <div className="flex items-center gap-3 pr-6 min-w-0">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: iconBg, color: iconColor }}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold" style={{ color: C.navy }}>
            {title}
          </div>
          <div className="text-xs mt-0.5" style={{ color: C.subtle }}>
            {desc}
          </div>
        </div>
      </div>
      <Toggle on={on} onChange={() => onChange(!on)} />
    </div>
  );
}

export function ExtensionSettings() {
  const { userId } = useAuth();
  const settingsUserId = userId ?? "";
  const { data: settings } = useSettingsQuery(settingsUserId);
  const saveIntegrationsMutation = useSaveIntegrations(settingsUserId);
  const [auto, setAuto] = useState(true);
  const [jira, setJira] = useState(true);
  const [github, setGithub] = useState(true);
  const [bitbucket, setBitbucket] = useState(false);
  const [slack, setSlack] = useState(false);
  const [teams, setTeams] = useState(false);
  const [confluence, setConfluence] = useState(false);
  const [notion, setNotion] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setAuto(settings.integrations.autoCaptureEvents);
    setJira(settings.integrations.jira);
    setGithub(settings.integrations.github);
    setBitbucket(settings.integrations.bitbucket);
    setSlack(settings.integrations.slack);
    setTeams(settings.integrations.teams);
    setConfluence(settings.integrations.confluence);
    setNotion(settings.integrations.notion);
  }, [settings]);

  function persist(next: Partial<IntegrationPrefs>) {
    if (!settings) return;
    const integrations = { ...settings.integrations, ...next };
    saveIntegrationsMutation.mutate(integrations);
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Capture preferences
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Automatic capture is coming soon. Choose what you want saved, and we will use these
            choices when it is ready.
          </p>
        </div>
        <div className="mt-3">
          <SettingRow
            title="Auto-capture events"
            desc="Surface a capture prompt when work is completed."
            right={
              <Toggle
                on={auto}
                onChange={(value) => {
                  setAuto(value);
                  persist({ autoCaptureEvents: value });
                }}
              />
            }
          />
        </div>
      </Card>

      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Development & Issue Tracking
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Capture merged PRs, code reviews, and ticket transitions.
          </p>
        </div>
        <div className="mt-3">
          <IntegrationRow
            icon={<JiraBrandIcon size={16} />}
            iconBg="var(--ev-accent-soft)"
            iconColor="#2684FF"
            title="Jira"
            desc="Trigger when a ticket moves to Done."
            on={jira}
            onChange={(value) => {
              setJira(value);
              persist({ jira: value });
            }}
          />
          <IntegrationRow
            icon={<GitHubBrandIcon size={16} />}
            iconBg="var(--ev-muted)"
            iconColor="#24292F"
            title="GitHub"
            desc="Trigger when a PR is merged with you as author or reviewer."
            on={github}
            onChange={(value) => {
              setGithub(value);
              persist({ github: value });
            }}
          />
          <IntegrationRow
            icon={<BitbucketBrandIcon size={16} />}
            iconBg="var(--ev-accent-soft)"
            iconColor="#2684FF"
            title="Bitbucket"
            desc="Capture merged pull requests and code reviews."
            on={bitbucket}
            onChange={(value) => {
              setBitbucket(value);
              persist({ bitbucket: value });
            }}
          />
        </div>
      </Card>

      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Communication
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Capture saved conversations, recaps, and channel highlights.
          </p>
        </div>
        <div className="mt-3">
          <IntegrationRow
            icon={<SlackBrandIcon size={16} />}
            iconBg="var(--ev-accent-soft)"
            iconColor="#4A154B"
            title="Slack"
            desc="Capture saved messages and channel threads tagged with #wins."
            on={slack}
            onChange={(value) => {
              setSlack(value);
              persist({ slack: value });
            }}
          />
          <IntegrationRow
            icon={<TeamsBrandIcon size={16} />}
            iconBg="#E8EAF6"
            iconColor="#6264A7"
            title="Microsoft Teams"
            desc="Capture meeting recaps and team channel mentions."
            on={teams}
            onChange={(value) => {
              setTeams(value);
              persist({ teams: value });
            }}
          />
        </div>
      </Card>

      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Documentation
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Capture docs, pages, and knowledge base contributions.
          </p>
        </div>
        <div className="mt-3">
          <IntegrationRow
            icon={<ConfluenceBrandIcon size={16} />}
            iconBg="var(--ev-accent-soft)"
            iconColor="#2684FF"
            title="Confluence"
            desc="Capture pages you author, edit, or get tagged in."
            on={confluence}
            onChange={(value) => {
              setConfluence(value);
              persist({ confluence: value });
            }}
          />
          <IntegrationRow
            icon={<NotionBrandIcon size={16} />}
            iconBg="var(--ev-muted)"
            iconColor="#000000"
            title="Notion"
            desc="Capture databases and docs you contribute to."
            on={notion}
            onChange={(value) => {
              setNotion(value);
              persist({ notion: value });
            }}
          />
        </div>
      </Card>
    </div>
  );
}
