import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BrandLogo } from "@/components/brand-logo";
import {
  CheckCircle,
  ChevronDown,
  ExternalLink,
  Link as LinkIcon,
  Plus,
  Settings,
  UserCircle2,
  X,
  AlignLeft,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useInsertEvidence } from "@/lib/api/evidence";
import { getFrameworkDisplayName, useSettingsQuery } from "@/lib/api/settings";
import { useFrameworkContext } from "@/context/FrameworkContext";
import { getCurrentTimeZone, toLocalDateString } from "@/lib/datetime";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";

type TabMode = "evidence" | "knowledge";

type PromptState = {
  schedule: string[];
  timezone: string;
  currentPromptLabel: string;
  promptActive: boolean;
  snoozeCount: number;
  snoozeMinutes: number;
};

type KnowledgeEntry = {
  id: string;
  createdAt: string;
  challenge: string;
  lesson: string;
  category?: string;
  capability?: string;
  referenceLinks: string[];
  userId: string;
};

const PRODUCTION_WEB_APP_URL = "https://getevitrace.com";
// Resolved at build time from VITE_WEB_APP_URL (see vite.config.ext.ts). Falls
// back to production so a plain `vite dev` of the web app still behaves.
const WEB_APP_BASE_URL =
  (import.meta.env.VITE_WEB_APP_URL as string | undefined)?.trim().replace(/\/$/, "") ||
  PRODUCTION_WEB_APP_URL;
const WEB_APP_ORIGINS = Array.from(
  new Set([WEB_APP_BASE_URL, PRODUCTION_WEB_APP_URL, "https://evitrace.vercel.app"]),
) as readonly string[];
const SETTINGS_URL = `${WEB_APP_BASE_URL}/settings/profile`;
const PROFILE_SETTINGS_URL = `${WEB_APP_BASE_URL}/settings/profile`;
const KNOWLEDGE_LOG_STORAGE_KEY_PREFIX = "evitrace.extension.knowledgeLog";

type BrowserTab = { id?: number; url?: string; windowId?: number };
type ChromeApi = {
  tabs?: {
    query: (queryInfo: Record<string, unknown>, callback: (tabs: BrowserTab[]) => void) => void;
    update: (tabId: number, updateProperties: { active?: boolean; url?: string }) => void;
    create: (createProperties: { url: string }) => void;
  };
  windows?: {
    update: (windowId: number, updateInfo: { focused?: boolean }) => void;
  };
  storage?: {
    local?: {
      get: (keys: string[], callback: (stored: Record<string, unknown>) => void) => void;
    };
  };
  runtime?: {
    sendMessage: (
      message: Record<string, unknown>,
      callback?: (response: { ok?: boolean; reason?: string } | undefined) => void,
    ) => void;
  };
};

function getChromeApi() {
  return (globalThis as typeof globalThis & { chrome?: ChromeApi }).chrome;
}

function getKnowledgeLogStorageKey(userId: string) {
  return `${KNOWLEDGE_LOG_STORAGE_KEY_PREFIX}.${userId || "anonymous"}`;
}

function openOrFocusTab(url: string, chromeApi: ChromeApi | undefined) {
  if (chromeApi?.tabs?.query && chromeApi?.tabs?.update && chromeApi?.tabs?.create) {
    chromeApi.tabs.query({}, (tabs: BrowserTab[]) => {
      const exactMatch = tabs.find((tab) => tab.url === url);
      const webAppMatch = tabs.find((tab) =>
        WEB_APP_ORIGINS.some((origin) => tab.url?.startsWith(origin)),
      );
      const target = exactMatch ?? webAppMatch;
      if (target?.id) {
        chromeApi.tabs.update(target.id, { active: true, url });
        if (typeof target.windowId === "number" && chromeApi.windows?.update) {
          chromeApi.windows.update(target.windowId, { focused: true });
        }
        return;
      }
      chromeApi.tabs.create({ url });
    });
    return;
  }
  window.open(url, "_blank");
}

function polishText(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return cleaned;
  const normalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /[.!?]$/.test(normalized) ? normalized : `${normalized}.`;
}

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length > 2);
}

function inferCompetency(
  title: string,
  description: string,
  categoryMap: Record<string, string[]>,
): { competency: string; category: string } | null {
  const categories = Object.keys(categoryMap);
  if (categories.length === 0) return null;

  const sourceTokens = tokenize(`${title} ${description}`);
  if (sourceTokens.length === 0) {
    const fallback = categories[0];
    return { competency: fallback, category: fallback };
  }

  let bestCategory = categories[0];
  let bestScore = -1;

  for (const categoryName of categories) {
    const categoryTokens = tokenize(categoryName);
    const itemTokens = (categoryMap[categoryName] ?? []).flatMap((item) => tokenize(item));
    const candidateTokens = [...categoryTokens, ...itemTokens];
    const score = sourceTokens.reduce((sum, sourceToken) => {
      return (
        sum +
        (candidateTokens.some(
          (candidateToken) =>
            candidateToken === sourceToken ||
            candidateToken.includes(sourceToken) ||
            sourceToken.includes(candidateToken),
        )
          ? 1
          : 0)
      );
    }, 0);

    if (score > bestScore) {
      bestScore = score;
      bestCategory = categoryName;
    }
  }

  return { competency: bestCategory, category: bestCategory };
}

// Wrapping dropdown so long category/subcategory text stays inside the popup
// instead of a native <select> list overflowing past the popup edges.
function PopupDropdown({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  return (
    <div ref={ref} className="relative w-full max-w-full">
      <button
        type="button"
        disabled={disabled}
        title={value || placeholder}
        onClick={() => setOpen((current) => !current)}
        className="w-full max-w-full min-w-0 min-h-10 py-2 pl-3 pr-8 text-sm rounded-lg border bg-[var(--ev-muted)] hover:bg-card outline-none text-left whitespace-normal wrap-break-word leading-snug transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          borderColor: "var(--ev-border)",
          color: value ? "var(--ev-navy)" : "var(--ev-subtle)",
        }}
      >
        {value || placeholder}
      </button>
      <ChevronDown
        size={14}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--ev-subtle)]"
      />
      {open && !disabled ? (
        <div
          className="absolute z-30 mt-1 w-full max-w-full rounded-lg border bg-card shadow-lg overflow-y-auto max-h-56"
          style={{ borderColor: "var(--ev-border)" }}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-sm text-[var(--ev-subtle)]">No options available</div>
          ) : (
            options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-sm whitespace-normal wrap-break-word leading-snug hover:bg-[var(--ev-muted)] text-[var(--ev-navy)]"
              >
                {option}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

function defaultPromptState(): PromptState {
  return {
    schedule: ["16:00"],
    timezone: getCurrentTimeZone(),
    currentPromptLabel: "",
    promptActive: false,
    snoozeCount: 0,
    snoozeMinutes: 15,
  };
}

export function ExtensionPopup({
  onDismiss,
  onSave,
  standalone = false,
}: {
  onDismiss: () => void;
  onSave: () => void;
  standalone?: boolean;
}) {
  const chromeApi = getChromeApi();
  const { user, userId, loading } = useAuth();
  const {
    currentFramework,
    categories: frameworkCategories,
    getQuestionsForCategory,
    isLoading,
  } = useFrameworkContext();
  const safeUserId = userId ?? "";
  const { data: settings } = useSettingsQuery(safeUserId);
  const insertEvidenceMutation = useInsertEvidence(safeUserId);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const successBannerTimeoutRef = useRef<number | null>(null);

  const [tab, setTab] = useState<TabMode>("evidence");
  const [promptState, setPromptState] = useState<PromptState>(defaultPromptState());
  const [knowledgeLog, setKnowledgeLog] = useState<KnowledgeEntry[]>([]);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [isSavingKnowledge, setIsSavingKnowledge] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceLink, setSourceLink] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [competency, setCompetency] = useState("");

  const [challenge, setChallenge] = useState("");
  const [lesson, setLesson] = useState("");
  const [knowledgeReferenceInput, setKnowledgeReferenceInput] = useState("");
  const [knowledgeReferenceLinks, setKnowledgeReferenceLinks] = useState<string[]>([]);

  const activeFrameworkDisplayName = useMemo(() => {
    if (!currentFramework) return "Built-in Template";
    return getFrameworkDisplayName({
      name: currentFramework.name,
      is_system_default: Boolean(currentFramework.isSystemDefault),
    });
  }, [currentFramework]);

  const categoryMap = useMemo(() => {
    const parsed = frameworkCategories.reduce<Record<string, string[]>>((acc, categoryName) => {
      acc[categoryName] = getQuestionsForCategory(categoryName);
      return acc;
    }, {});

    return parsed;
  }, [frameworkCategories, getQuestionsForCategory]);
  const competencies = useMemo(() => Object.keys(categoryMap), [categoryMap]);
  const hasFrameworkTaxonomy = competencies.length > 0;

  const knowledgeReferenceInputValid =
    !knowledgeReferenceInput || /^https?:\/\/\S+\.\S+/i.test(knowledgeReferenceInput);

  useEffect(() => {
    const categoryOptions = competencies;
    if (isLoading) return;
    if (categoryOptions.length === 0) {
      if (category) setCategory("");
      if (subcategory) setSubcategory("");
      if (competency) setCompetency("");
      return;
    }
    if (!categoryOptions.includes(category)) {
      const nextCategory = categoryOptions[0];
      setCategory(nextCategory);
      setCompetency(nextCategory);
      setSubcategory(categoryMap[nextCategory]?.[0] ?? "");
    } else {
      const subOptions = categoryMap[category] ?? [];
      if (!subOptions.includes(subcategory)) {
        setSubcategory(subOptions[0] ?? "");
      }
      if (competency !== category) {
        setCompetency(category);
      }
    }
  }, [category, categoryMap, competencies, competency, isLoading, subcategory]);

  useEffect(() => {
    if (!chromeApi?.storage?.local) return;
    chromeApi.storage.local.get(
      [
        "evitrace_prompt_schedule",
        "evitrace_timezone",
        "evitrace_current_prompt_label",
        "evitrace_prompt_active",
        "evitrace_snooze_count",
        "evitrace_snooze_minutes",
      ],
      (stored: Record<string, unknown>) => {
        setPromptState({
          schedule: Array.isArray(stored.evitrace_prompt_schedule)
            ? (stored.evitrace_prompt_schedule as string[])
            : ["16:00"],
          timezone:
            typeof stored.evitrace_timezone === "string"
              ? stored.evitrace_timezone
              : getCurrentTimeZone(),
          currentPromptLabel:
            typeof stored.evitrace_current_prompt_label === "string"
              ? stored.evitrace_current_prompt_label
              : "",
          promptActive: Boolean(stored.evitrace_prompt_active),
          snoozeCount: Number(stored.evitrace_snooze_count ?? 0),
          snoozeMinutes: Number(stored.evitrace_snooze_minutes ?? 15),
        });
      },
    );
  }, [chromeApi?.storage?.local]);

  useEffect(() => {
    if (!chromeApi?.runtime?.sendMessage || !settings) return;
    const notifications = settings.notifications;
    chromeApi.runtime.sendMessage({
      type: "UPDATE_PROMPT_CONFIG",
      scheduleTimes: notifications.dailyReminder ? notifications.extensionPromptTimes : [],
      snoozeMinutes: notifications.extensionSnoozeMinutes,
      weekdaysOnly: notifications.extensionWeekdaysOnly,
      timezone: notifications.extensionTimezone || getCurrentTimeZone(),
    });
  }, [chromeApi?.runtime?.sendMessage, settings]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!profileMenuRef.current) return;
      if (!profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (successBannerTimeoutRef.current !== null) {
        window.clearTimeout(successBannerTimeoutRef.current);
      }
    };
  }, []);

  const promptSummary = useMemo(() => {
    if (promptState.currentPromptLabel) return promptState.currentPromptLabel;
    if (settings) {
      const n = settings.notifications;
      const schedule = n.dailyReminder ? n.extensionPromptTimes.join(", ") : "Disabled";
      return `Prompt schedule: ${schedule} ${n.extensionTimezone}${n.extensionWeekdaysOnly ? " (Mon-Fri)" : ""}`;
    }
    return `Prompt schedule: ${promptState.schedule.join(", ")} ${promptState.timezone} (Mon-Fri)`;
  }, [promptState.currentPromptLabel, promptState.schedule, promptState.timezone, settings]);

  const canSaveEvidence =
    Boolean(userId) &&
    hasFrameworkTaxonomy &&
    title.trim().length > 0 &&
    category.trim().length > 0 &&
    subcategory.trim().length > 0 &&
    competency.trim().length > 0;

  const canSaveKnowledge =
    Boolean(userId) &&
    challenge.trim().length > 0 &&
    lesson.trim().length > 0 &&
    knowledgeReferenceInputValid;

  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const raw = window.localStorage.getItem(getKnowledgeLogStorageKey(userId));
    if (!raw) {
      setKnowledgeLog([]);
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Array<
        KnowledgeEntry & {
          referenceLink?: string;
        }
      >;
      if (!Array.isArray(parsed)) return;
      const normalized = parsed.map((entry) => ({
        ...entry,
        referenceLinks: Array.isArray(entry.referenceLinks)
          ? entry.referenceLinks.filter((link): link is string => typeof link === "string")
          : entry.referenceLink
            ? [entry.referenceLink]
            : [],
      }));
      setKnowledgeLog(normalized.slice(0, 40));
    } catch {
      setKnowledgeLog([]);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    window.localStorage.setItem(
      getKnowledgeLogStorageKey(userId),
      JSON.stringify(knowledgeLog.slice(0, 40)),
    );
  }, [knowledgeLog, userId]);

  function handleOpenSettings() {
    openOrFocusTab(SETTINGS_URL, chromeApi);
  }

  function showSuccessBannerMessage(message: string) {
    setSuccessBanner(message);
    if (successBannerTimeoutRef.current !== null) {
      window.clearTimeout(successBannerTimeoutRef.current);
    }
    successBannerTimeoutRef.current = window.setTimeout(() => {
      setSuccessBanner(null);
      successBannerTimeoutRef.current = null;
    }, 3000);
  }

  function handleOpenProfileSettings() {
    setShowProfileMenu(false);
    openOrFocusTab(PROFILE_SETTINGS_URL, chromeApi);
  }

  function handleWritingHelpers() {
    if (!hasFrameworkTaxonomy) {
      toast.info("No active framework categories available yet.");
      return;
    }
    if (!title.trim() && !description.trim()) {
      toast.info("Enter title or description first.");
      return;
    }
    const mapped = inferCompetency(title, description, categoryMap);
    if (!mapped) {
      toast.info("No active framework categories available yet.");
      return;
    }
    const previous = { title, description, category, competency, subcategory };
    setCategory(mapped.category);
    setCompetency(mapped.competency);
    setSubcategory(categoryMap[mapped.category]?.[0] ?? "");
    if (title.trim()) setTitle(polishText(title));
    if (description.trim()) setDescription(polishText(description));
    toast.success("Formatting tidied and competency suggested.", {
      action: {
        label: "Undo",
        onClick: () => {
          setTitle(previous.title);
          setDescription(previous.description);
          setCategory(previous.category);
          setCompetency(previous.competency);
          setSubcategory(previous.subcategory);
        },
      },
    });
  }

  function handleSaveEvidence() {
    if (!canSaveEvidence) return;
    insertEvidenceMutation.mutate(
      {
        id: "",
        date: toLocalDateString(),
        source: promptState.promptActive ? "Extension Prompt" : "Extension Manual",
        category: category.trim(),
        competency: competency.trim(),
        title: title.trim(),
        description: `${description.trim()}\n\nSubcategory: ${subcategory.trim()}`,
        link: sourceLink.trim(),
        status: "Pending Review",
        matchState: "Unset",
        managerNotes: "",
        isArchived: false,
        createdAt: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          setTitle("");
          setDescription("");
          setSourceLink("");
          setCategory("");
          setSubcategory("");
          setCompetency("");
          showSuccessBannerMessage("Evidence captured successfully!");
        },
        onError: (error) => {
          toast.error(getSafeErrorMessage(error, "Unable to save evidence right now."));
        },
      },
    );
  }

  function handleSaveKnowledge() {
    if (!canSaveKnowledge || !userId || isSavingKnowledge) return;
    const referencesSummary =
      knowledgeReferenceLinks.length > 0
        ? `\n\nReference Links:\n${knowledgeReferenceLinks.map((link) => `- ${link}`).join("\n")}`
        : "";
    const payload = {
      user_id: userId,
      title: challenge.trim(),
      description: `${lesson.trim()}${referencesSummary}`,
      reference_links: knowledgeReferenceLinks,
    };
    setIsSavingKnowledge(true);
    void supabase
      .from("knowledge_items")
      .insert(payload as never)
      .then(({ error }) => {
        if (error) {
          toast.error(getSafeErrorMessage(error, "Unable to save knowledge right now."));
          return;
        }
        const entry: KnowledgeEntry = {
          id: `k-${Date.now()}`,
          createdAt: new Date().toISOString(),
          challenge: challenge.trim(),
          lesson: lesson.trim(),
          referenceLinks: knowledgeReferenceLinks,
          userId,
        };
        setKnowledgeLog((previous) => [entry, ...previous].slice(0, 40));
        setChallenge("");
        setLesson("");
        setKnowledgeReferenceInput("");
        setKnowledgeReferenceLinks([]);
        showSuccessBannerMessage("Knowledge log saved!");
      })
      .finally(() => {
        setIsSavingKnowledge(false);
      });
  }

  function handleAddKnowledgeReference() {
    const trimmed = knowledgeReferenceInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/\S+\.\S+/i.test(trimmed)) {
      toast.error("Enter a valid URL starting with http:// or https://");
      return;
    }
    setKnowledgeReferenceLinks((previous) => {
      if (previous.some((link) => link.toLowerCase() === trimmed.toLowerCase())) return previous;
      return [...previous, trimmed];
    });
    setKnowledgeReferenceInput("");
  }

  function handleRemoveKnowledgeReference(linkToRemove: string) {
    setKnowledgeReferenceLinks((previous) => previous.filter((link) => link !== linkToRemove));
  }

  function handleSnooze() {
    if (!chromeApi?.runtime?.sendMessage) return;
    chromeApi.runtime.sendMessage(
      { type: "SNOOZE_PROMPT" },
      (response: { ok?: boolean; snoozeMinutes?: number }) => {
        if (response?.ok) {
          setPromptState((state) => ({ ...state, snoozeCount: 1 }));
          toast.success(
            `Snoozed for ${
              response.snoozeMinutes ??
              settings?.notifications.extensionSnoozeMinutes ??
              promptState.snoozeMinutes
            } minutes`,
          );
        } else {
          toast.info("Snooze already used for this prompt.");
        }
      },
    );
  }

  function handleCloseForNow() {
    if (chromeApi?.runtime?.sendMessage) {
      chromeApi.runtime.sendMessage({ type: "CLEAR_PROMPT_ACTIVE" });
    }
    onDismiss();
  }

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-card text-[var(--ev-slate)] text-sm">
        Loading Evitrace...
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className="w-full h-full bg-card border rounded-lg p-4"
        style={{ borderColor: "var(--ev-border)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo size={28} />
          </div>
          <button
            onClick={onDismiss}
            className="p-1 rounded-md hover:bg-[var(--ev-muted)] text-[var(--ev-slate)]"
          >
            <X size={14} />
          </button>
        </div>
        <div
          className="mt-4 rounded-md border p-4 bg-linear-to-b from-[var(--ev-bg)] to-card"
          style={{ borderColor: "var(--ev-accent-line)" }}
        >
          <div className="text-sm font-semibold text-[var(--ev-navy)]">Welcome to Evitrace!</div>
          <div className="mt-2 text-xs leading-relaxed text-[var(--ev-slate)]">
            Please sign in or create an account on the web platform to start capturing your career
            evidence.
          </div>
          <button
            type="button"
            onClick={() => openOrFocusTab(`${WEB_APP_BASE_URL}/`, chromeApi)}
            className="mt-4 h-10 w-full rounded-lg text-sm font-semibold text-[var(--ev-on-action)]"
            style={{ background: "var(--ev-action)" }}
          >
            Open Web App
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      className={
        standalone
          ? "w-[460px] h-[680px] rounded-lg shadow-none border bg-card flex flex-col overflow-hidden"
          : "fixed bottom-6 right-6 w-[460px] h-[680px] rounded-lg shadow-xl border bg-card z-40 flex flex-col overflow-hidden"
      }
      style={{ borderColor: "var(--ev-border)" }}
    >
      <div className="shrink-0 px-4 py-3 border-b" style={{ borderColor: "var(--ev-border)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo size={28} />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleOpenSettings}
              className="p-1.5 rounded-md hover:bg-[var(--ev-muted)] text-[var(--ev-slate)]"
              title="Open settings"
            >
              <Settings size={14} />
            </button>
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setShowProfileMenu((open) => !open)}
                className="p-1.5 rounded-md hover:bg-[var(--ev-muted)] text-[var(--ev-slate)]"
                title="Open user menu"
              >
                <UserCircle2 size={14} />
              </button>
              {showProfileMenu ? (
                <div
                  className="absolute right-0 mt-1.5 w-56 rounded-md border bg-card shadow-lg p-2 z-10"
                  style={{ borderColor: "var(--ev-border)" }}
                >
                  <button
                    type="button"
                    onClick={handleOpenProfileSettings}
                    className="w-full text-left text-[11px] font-semibold text-[var(--ev-navy)] hover:text-[var(--ev-accent)]"
                  >
                    {user.fullName || "Unnamed user"}
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenProfileSettings}
                    className="mt-0.5 w-full text-left text-[11px] text-[var(--ev-subtle)] break-all hover:text-[var(--ev-accent)]"
                  >
                    {user.email}
                  </button>
                  <div
                    className="mt-1.5 pt-1.5 border-t text-[11px] text-[var(--ev-slate)]"
                    style={{ borderColor: "var(--ev-border)" }}
                  >
                    Seniority:{" "}
                    <span className="font-semibold text-[var(--ev-navy)]">
                      {user.currentLevel || "Not set"}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleCloseForNow}
              className="p-1.5 rounded-md hover:bg-[var(--ev-muted)] text-[var(--ev-slate)]"
              title="Close"
            >
              <X size={14} />
            </button>
          </div>
        </div>
        <div className="mt-2 text-[11px] text-[var(--ev-subtle)]">
          <span className="font-medium">{promptSummary}</span>
        </div>
        <div className="mt-1 text-[11px] text-[var(--ev-subtle)]">
          Active framework: <span className="font-medium">{activeFrameworkDisplayName}</span>
        </div>
        {!isLoading && !hasFrameworkTaxonomy ? (
          <div className="mt-1 text-[11px] text-[var(--ev-red)]">
            No active framework categories found. Open Settings in the web app to select or import a
            framework.
          </div>
        ) : null}
      </div>

      <div className="px-4 pt-3">
        {successBanner ? (
          <div
            className="mb-3 rounded-lg border px-3 py-2 bg-[var(--ev-green-soft)]"
            style={{ borderColor: "var(--ev-green-line)" }}
          >
            <div className="text-xs font-semibold text-[var(--ev-green-ink)]">{successBanner}</div>
          </div>
        ) : null}
        <div
          className="inline-flex rounded-md border p-0.5"
          style={{ borderColor: "var(--ev-border)" }}
        >
          <button
            type="button"
            onClick={() => setTab("evidence")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
              tab === "evidence"
                ? "bg-[var(--ev-action)] text-[var(--ev-on-action)]"
                : "text-[var(--ev-slate)]"
            }`}
          >
            Capture Evidence
          </button>
          <button
            type="button"
            onClick={() => setTab("knowledge")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
              tab === "knowledge"
                ? "bg-[var(--ev-action)] text-[var(--ev-on-action)]"
                : "text-[var(--ev-slate)]"
            }`}
          >
            Log Knowledge
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {tab === "evidence" ? (
          <>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Title <span className="text-[var(--ev-red)]">*</span>
              </label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What did you accomplish?"
                className="w-full h-10 rounded-lg border px-3 text-sm text-[var(--ev-navy)] bg-[var(--ev-muted)] focus:bg-card outline-none"
                style={{ borderColor: "var(--ev-border)" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Description / Context <span className="normal-case font-medium">(optional)</span>
              </label>
              <textarea
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Capture the challenge, action, and outcome."
                className="w-full min-h-[180px] resize-y rounded-lg border bg-[var(--ev-muted)] p-3 text-sm leading-relaxed text-[var(--ev-navy)] outline-none transition-all focus:bg-card focus:border-[var(--ev-accent)] focus:ring-2 focus:ring-[var(--ev-accent-line)]"
                style={{ borderColor: "var(--ev-border)" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Source Link <span className="normal-case font-medium">(optional)</span>
              </label>
              <input
                value={sourceLink}
                onChange={(event) => setSourceLink(event.target.value)}
                placeholder="https://example.com/reference"
                className="w-full h-10 rounded-lg border px-3 text-sm text-[var(--ev-navy)] bg-[var(--ev-muted)] focus:bg-card outline-none"
                style={{ borderColor: "var(--ev-border)" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Competency Category <span className="text-[var(--ev-red)]">*</span>
              </label>
              <PopupDropdown
                value={category}
                onChange={(nextCategory) => {
                  setCategory(nextCategory);
                  setCompetency(nextCategory);
                  setSubcategory("");
                }}
                options={competencies}
                placeholder={
                  hasFrameworkTaxonomy ? "Select category" : "No framework categories available"
                }
                disabled={!hasFrameworkTaxonomy}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Subcategory <span className="text-[var(--ev-red)]">*</span>
              </label>
              <PopupDropdown
                value={subcategory}
                onChange={setSubcategory}
                options={category ? (categoryMap[category] ?? []) : []}
                placeholder={
                  !hasFrameworkTaxonomy
                    ? "No framework categories available"
                    : category
                      ? "Select subcategory"
                      : "Select category first"
                }
                disabled={!hasFrameworkTaxonomy || !category}
              />
            </div>
            <div
              className="rounded-lg border p-2.5 bg-[var(--ev-bg)]"
              style={{ borderColor: "var(--ev-border)" }}
            >
              <div className="text-[11px] font-semibold text-[var(--ev-slate)] flex items-center gap-1.5">
                <AlignLeft size={12} />
                Writing helpers
              </div>
              <div className="mt-1 text-[11px] text-[var(--ev-subtle)]">
                Cleans up spacing and punctuation, and suggests a likely competency from your text.
                Review before saving.
              </div>
              <button
                type="button"
                onClick={handleWritingHelpers}
                className="mt-2 h-8 px-2.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1"
                style={{ borderColor: "var(--ev-border)", color: "var(--ev-accent)" }}
                disabled={!hasFrameworkTaxonomy}
              >
                <AlignLeft size={12} />
                Tidy + suggest competency
              </button>
              <div className="mt-1 text-[11px] text-[var(--ev-subtle)]">
                Suggested competency:{" "}
                <span className="font-semibold text-[var(--ev-navy)]">
                  {competency || "Not mapped yet"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Core Activity / Challenge <span className="text-[var(--ev-red)]">*</span>
              </label>
              <textarea
                rows={6}
                value={challenge}
                onChange={(event) => setChallenge(event.target.value)}
                placeholder="What challenge did you run into?"
                className="w-full min-h-[180px] resize-y rounded-lg border bg-[var(--ev-muted)] p-3 text-sm leading-relaxed text-[var(--ev-navy)] outline-none transition-all focus:bg-card focus:border-[var(--ev-accent)] focus:ring-2 focus:ring-[var(--ev-accent-line)]"
                style={{ borderColor: "var(--ev-border)" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                Solution / Lesson Learned <span className="text-[var(--ev-red)]">*</span>
              </label>
              <textarea
                rows={6}
                value={lesson}
                onChange={(event) => setLesson(event.target.value)}
                placeholder="What did you learn that you can reuse later?"
                className="w-full min-h-[180px] resize-y rounded-lg border bg-[var(--ev-muted)] p-3 text-sm leading-relaxed text-[var(--ev-navy)] outline-none transition-all focus:bg-card focus:border-[var(--ev-accent)] focus:ring-2 focus:ring-[var(--ev-accent-line)]"
                style={{ borderColor: "var(--ev-border)" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block text-[var(--ev-subtle)]">
                External Reference Links <span className="normal-case font-medium">(optional)</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <LinkIcon
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--ev-subtle)]"
                  />
                  <input
                    value={knowledgeReferenceInput}
                    onChange={(event) => setKnowledgeReferenceInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleAddKnowledgeReference();
                      }
                    }}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full h-9 rounded-lg border pl-8 pr-3 text-sm text-[var(--ev-navy)] bg-[var(--ev-muted)] focus:bg-card outline-none"
                    style={{ borderColor: "var(--ev-border)" }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddKnowledgeReference}
                  className="h-9 px-2.5 rounded-md border text-[11px] font-semibold text-[var(--ev-accent)] inline-flex items-center gap-1"
                  style={{ borderColor: "var(--ev-border)" }}
                >
                  <Plus size={12} />
                  Add Reference Link
                </button>
              </div>
              {!knowledgeReferenceInputValid ? (
                <div className="mt-1 text-[11px] text-[var(--ev-red)]">
                  Enter a valid URL starting with http:// or https://
                </div>
              ) : null}
              {knowledgeReferenceLinks.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {knowledgeReferenceLinks.map((link) => (
                    <span
                      key={link}
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] text-[var(--ev-accent)] bg-[var(--ev-accent-soft)]"
                      style={{ borderColor: "var(--ev-accent-line)" }}
                    >
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        Link
                        <ExternalLink size={11} />
                      </a>
                      <button
                        type="button"
                        aria-label={`Remove reference link ${link}`}
                        onClick={() => handleRemoveKnowledgeReference(link)}
                        className="rounded-full p-0.5 hover:bg-[var(--ev-accent-line)]"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <div
              className="rounded-lg border p-2.5 bg-[var(--ev-bg)]"
              style={{ borderColor: "var(--ev-border)" }}
            >
              <div className="text-[11px] font-semibold text-[var(--ev-slate)] mb-1">
                Recent Knowledge Logs
              </div>
              {knowledgeLog.length === 0 ? (
                <div className="text-[11px] text-[var(--ev-subtle)]">No entries yet.</div>
              ) : (
                <div className="space-y-1.5 max-h-28 overflow-y-auto">
                  {knowledgeLog.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="text-[11px] text-[var(--ev-slate)]">
                      <span className="font-semibold">{entry.challenge}</span>
                      <div className="text-[var(--ev-subtle)]">{entry.lesson}</div>
                      {entry.referenceLinks?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {entry.referenceLinks.map((link) => (
                            <a
                              key={link}
                              href={link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] text-[var(--ev-accent)] hover:underline"
                              style={{
                                borderColor: "var(--ev-accent-line)",
                                background: "var(--ev-accent-soft)",
                              }}
                            >
                              External reference
                              <ExternalLink size={10} />
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div
        className="shrink-0 px-4 py-3 border-t flex items-center justify-between gap-2 bg-[var(--ev-bg)]"
        style={{ borderColor: "var(--ev-border)" }}
      >
        <div className="flex items-center gap-2">
          {promptState.promptActive && promptState.snoozeCount === 0 && (
            <button
              type="button"
              onClick={handleSnooze}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold text-[var(--ev-slate)] hover:bg-[var(--ev-muted)]"
            >
              Snooze
            </button>
          )}
          <button
            type="button"
            onClick={handleCloseForNow}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold text-[var(--ev-slate)] hover:bg-[var(--ev-muted)]"
          >
            Close
          </button>
        </div>

        {tab === "evidence" ? (
          <button
            type="button"
            disabled={!canSaveEvidence || insertEvidenceMutation.isPending}
            onClick={handleSaveEvidence}
            className="px-3 py-1.5 rounded-md text-sm font-semibold text-[var(--ev-on-action)] inline-flex items-center gap-1.5 disabled:opacity-50"
            style={{ background: "var(--ev-action)" }}
          >
            <CheckCircle size={14} />
            Save Evidence
          </button>
        ) : (
          <button
            type="button"
            disabled={!canSaveKnowledge || isSavingKnowledge}
            onClick={handleSaveKnowledge}
            className="px-3 py-1.5 rounded-md text-sm font-semibold text-[var(--ev-on-action)] inline-flex items-center gap-1.5 disabled:opacity-50"
            style={{ background: "var(--ev-action)" }}
          >
            <CheckCircle size={14} />
            Save Knowledge
          </button>
        )}
      </div>
    </motion.div>
  );
}
