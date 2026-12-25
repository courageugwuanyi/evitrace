import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CloudUpload,
  Download,
  Layers,
  Loader2,
  Plus,
  Save,
  Trash2,
  ListChecks,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/features/home/shared/overlays";
import {
  MATRIX_PILLARS,
  SAMPLE_MATRIX_TEMPLATE,
  levelFromCurrentRole,
  normalizeMatrix,
} from "@/features/home/assessment/competency-matrix";
import {
  SAMPLE_CATEGORY_CSV_TEMPLATE,
  SAMPLE_CATEGORY_FRAMEWORK_TEMPLATE,
  categoryDraftToCsv,
  draftToCategoryMatrix,
  handbookToMatrix,
  parseCategoryCsv,
  parseCategoryJson,
  parseHandbookText,
  type CategoryFrameworkDraft,
  type ParsedHandbook,
} from "@/features/home/settings/category-framework";
import {
  parseFrameworkCategoryMap,
  resolveFrameworkCategoryEntries,
} from "@/features/home/shared/framework-taxonomy";
import { C, Card, Field, GhostBtn, Input, PrimaryBtn, Select } from "@/features/home/shared/ui-kit";
import {
  getFrameworkDisplayName,
  useSetActiveFramework,
  type FrameworkOption,
} from "@/lib/api/settings";
import { useAuth } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";

const truncateFrameworkLabel = (label: string, maxLength = 56): string => {
  const normalized = label.trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
};

const downloadBlob = (filename: string, contents: string, mime: string) => {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

export function FrameworkSettings() {
  const { userId, user } = useAuth();
  const frameworkUserId = userId ?? "";
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [selectedFrameworkId, setSelectedFrameworkId] = useState("");
  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [rawText, setRawText] = useState("");
  const [handbookName, setHandbookName] = useState("");
  const [handbookPreview, setHandbookPreview] = useState<ParsedHandbook | null>(null);

  const { data: frameworkOptions = [], isLoading: loadingFrameworks } = useQuery({
    queryKey: ["framework-options", frameworkUserId],
    enabled: Boolean(frameworkUserId),
    queryFn: async (): Promise<FrameworkOption[]> => {
      const { data, error } = await (supabase.from("competency_frameworks") as any)
        .select("id,name,description,is_system_default,matrix,created_at")
        .or(`is_system_default.eq.true,user_id.eq.${frameworkUserId}`)
        .order("is_system_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as FrameworkOption[];
    },
  });

  const { data: profileActiveFrameworkId = null } = useQuery({
    queryKey: ["profile-active-framework", frameworkUserId],
    enabled: Boolean(frameworkUserId),
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await (supabase.from("profiles") as any)
        .select("active_framework_id")
        .eq("id", frameworkUserId)
        .maybeSingle();
      if (error) throw error;
      return (data?.active_framework_id as string | null) ?? null;
    },
  });

  const setActiveFrameworkMutation = useSetActiveFramework(frameworkUserId);
  const [frameworkPendingDelete, setFrameworkPendingDelete] = useState<FrameworkOption | null>(
    null,
  );

  const deleteFrameworkMutation = useMutation({
    mutationFn: async (framework: FrameworkOption) => {
      if (!frameworkUserId) throw new Error("Sign in to remove frameworks.");
      if (framework.is_system_default) {
        throw new Error("Built-in frameworks cannot be removed.");
      }
      const { error } = await (supabase.from("competency_frameworks") as any)
        .delete()
        .eq("id", framework.id)
        .eq("user_id", frameworkUserId)
        .eq("is_system_default", false);
      if (error) throw error;
      return framework.id;
    },
    onSuccess: async (deletedId) => {
      const wasActive = profileActiveFrameworkId === deletedId;
      const remaining = frameworkOptions.filter((f) => f.id !== deletedId);
      // When the active framework is removed, fall back to the built-in default.
      const fallback = remaining.find((f) => f.is_system_default) ?? remaining[0] ?? null;
      if (wasActive && fallback) {
        setSelectedFrameworkId(fallback.id);
        await setActiveFrameworkMutation.mutateAsync(fallback.id);
      } else if (selectedFrameworkId === deletedId) {
        setSelectedFrameworkId(fallback?.id ?? "");
      }
      void queryClient.invalidateQueries({ queryKey: ["framework-options", frameworkUserId] });
      void queryClient.invalidateQueries({
        queryKey: ["profile-active-framework", frameworkUserId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["active-framework-context", frameworkUserId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["active-framework-matrix", frameworkUserId],
      });
      void queryClient.invalidateQueries({ queryKey: ["profile", frameworkUserId] });
      toast.success("Framework removed.");
    },
    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to remove framework right now."));
    },
  });

  const saveFrameworkMutation = useMutation({
    mutationFn: async ({
      name,
      matrix,
      description,
    }: {
      name: string;
      matrix: unknown;
      description?: string;
    }) => {
      const trimmedName = name.trim();
      // Prevent duplicates: block names that already exist as a built-in default or
      // as one of this user's own frameworks (case-insensitive).
      const { data: existing, error: existingError } = await (
        supabase.from("competency_frameworks") as any
      )
        .select("id,name,is_system_default")
        .or(`is_system_default.eq.true,user_id.eq.${frameworkUserId}`);
      if (existingError) throw existingError;
      const clash = (existing ?? []).find(
        (f: { name: string }) => f.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (clash) {
        throw new Error(
          clash.is_system_default
            ? `"${trimmedName}" is a built-in framework. Pick a different name.`
            : `You already have a framework named "${trimmedName}". Pick a different name or edit the existing one.`,
        );
      }
      const { data, error } = await (supabase.from("competency_frameworks") as any)
        .insert({
          user_id: frameworkUserId,
          name: trimmedName,
          description: description ?? null,
          is_system_default: false,
          matrix,
        })
        .select("id")
        .single();
      if (error) throw error;
      const frameworkId = data.id as string;
      const { error: profileError } = await (supabase.from("profiles") as any)
        .update({ active_framework_id: frameworkId })
        .eq("id", frameworkUserId);
      if (profileError) throw profileError;
      return frameworkId;
    },
    onSuccess: (frameworkId) => {
      setSelectedFrameworkId(frameworkId);
      setMismatch(false);
      queryClient.setQueryData(["profile-active-framework", frameworkUserId], frameworkId);
      void queryClient.invalidateQueries({ queryKey: ["framework-options", frameworkUserId] });
      void queryClient.invalidateQueries({
        queryKey: ["profile-active-framework", frameworkUserId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["active-framework-matrix", frameworkUserId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["active-framework-context", frameworkUserId],
      });
      void queryClient.invalidateQueries({ queryKey: ["profile", frameworkUserId] });
      toast.success("Framework saved and activated.");
    },
    onError: (error: Error) => {
      toast.error(getSafeErrorMessage(error, "Unable to save framework right now."));
    },
  });

  useEffect(() => {
    if (profileActiveFrameworkId && selectedFrameworkId !== profileActiveFrameworkId) {
      setSelectedFrameworkId(profileActiveFrameworkId);
      return;
    }
    if (!selectedFrameworkId && frameworkOptions.length > 0) {
      setSelectedFrameworkId(frameworkOptions[0].id);
    }
  }, [frameworkOptions, profileActiveFrameworkId, selectedFrameworkId]);

  const activeFramework = useMemo(() => {
    if (frameworkOptions.length === 0) return null;
    return frameworkOptions.find((f) => f.id === selectedFrameworkId) ?? frameworkOptions[0];
  }, [frameworkOptions, selectedFrameworkId]);

  const activeMatrix = useMemo(
    () => (activeFramework ? normalizeMatrix(activeFramework.matrix) : null),
    [activeFramework],
  );
  const hasCategoryPreview = Boolean(parseFrameworkCategoryMap(activeFramework?.matrix ?? null));
  const activeCategoryEntries = useMemo(
    () => resolveFrameworkCategoryEntries(activeFramework?.matrix ?? null),
    [activeFramework],
  );
  const frameworkTracks = useMemo(() => {
    if (hasCategoryPreview) {
      return activeCategoryEntries.map(([categoryName, details], index) => {
        const expectations = [details.summary, ...details.items.map((item) => `• ${item}`)]
          .filter((entry): entry is string => Boolean(entry && entry.trim().length > 0))
          .join("\n");
        return {
          id: `${categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index}`,
          label: categoryName,
          levels: [
            {
              rank: 1,
              title: "Expectations",
              expectationsDescription: expectations || "No expectations defined yet.",
            },
          ],
        };
      });
    }
    if (!activeMatrix) return [];
    const levelMeta = [
      { key: "junior" as const, rank: 1, title: "Junior" },
      { key: "mid" as const, rank: 2, title: "Mid" },
      { key: "senior" as const, rank: 3, title: "Senior" },
    ];
    return MATRIX_PILLARS.map((pillar) => ({
      id: pillar.key,
      label: pillar.label,
      levels: levelMeta.map((level) => {
        const expectations = (activeMatrix[level.key][pillar.key] ?? [])
          .map((item) => `• ${item}`)
          .join("\n");
        return {
          rank: level.rank,
          title: level.title,
          expectationsDescription: expectations || "No expectations defined yet.",
        };
      }),
    }));
  }, [activeCategoryEntries, activeMatrix, hasCategoryPreview]);

  const activeTrack = useMemo(
    () =>
      frameworkTracks.find((track) => track.id === selectedTrackId) ?? frameworkTracks[0] ?? null,
    [frameworkTracks, selectedTrackId],
  );
  const activeLevel = levelFromCurrentRole(user?.currentLevel);
  const isActiveSelection =
    Boolean(profileActiveFrameworkId) && selectedFrameworkId === profileActiveFrameworkId;

  useEffect(() => {
    if (frameworkTracks.length === 0) {
      setSelectedTrackId("");
      return;
    }
    if (!frameworkTracks.some((track) => track.id === selectedTrackId)) {
      setSelectedTrackId(frameworkTracks[0].id);
    }
  }, [frameworkTracks, selectedTrackId]);

  const linkSelectedFramework = (nextFrameworkId: string) => {
    if (!frameworkUserId) {
      toast.error("Sign in to change framework preferences.");
      return;
    }
    setSelectedFrameworkId(nextFrameworkId);
    setActiveFrameworkMutation.mutate(nextFrameworkId, {
      onSuccess: () => {
        toast.success("Active framework updated.");
      },
    });
  };

  const importFrameworkJson = async (file: File) => {
    if (!frameworkUserId) {
      toast.error("Sign in before importing frameworks.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".json")) {
      toast.error("Only JSON files are supported for advanced import.");
      return;
    }

    setMismatch(false);
    setParsing(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const categoryDraft = parseCategoryJson(parsed);
      if (categoryDraft) {
        const frameworkName = file.name.replace(/\.json$/i, "").trim() || "Imported Categories";
        saveFrameworkMutation.mutate({
          name: frameworkName,
          matrix: draftToCategoryMatrix(categoryDraft),
          description: "Imported from category JSON upload.",
        });
        return;
      }
      const matrix = normalizeMatrix(parsed);
      if (!matrix) {
        setMismatch(true);
        toast.error(
          "Invalid framework JSON. Use category JSON or a junior/mid/senior matrix template.",
        );
        return;
      }

      const frameworkName = file.name.replace(/\.json$/i, "").trim() || "Imported Framework";
      saveFrameworkMutation.mutate({
        name: frameworkName,
        matrix,
        description: "Imported from JSON template upload.",
      });
    } catch {
      setMismatch(true);
      toast.error("Unable to parse JSON file. Please verify the file format.");
    } finally {
      setParsing(false);
    }
  };

  const processRawTextIntoFramework = () => {
    if (!rawText.trim()) {
      toast.error("Paste source text before processing.");
      return;
    }
    const parsed = parseHandbookText(rawText);
    if (!parsed || parsed.categories.length === 0) {
      toast.error(
        "Couldn't find competencies in that text. Check that each competency has a name and sub-skills, then try again.",
      );
      return;
    }
    setHandbookPreview(parsed);
  };

  const saveHandbookFramework = () => {
    if (!frameworkUserId) {
      toast.error("Sign in before importing frameworks.");
      return;
    }
    if (!handbookPreview) return;
    const name = handbookName.trim() || "Imported competency framework";
    saveFrameworkMutation.mutate(
      {
        name,
        matrix: handbookToMatrix(handbookPreview),
        description: "Imported from handbook text.",
      },
      {
        onSuccess: () => {
          setHandbookPreview(null);
          setRawText("");
          setHandbookName("");
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Active framework
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Choose the competency framework used for assessments and promotion readiness.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <Field label="Framework">
            <div className="flex items-center gap-2">
              <Select
                icon={<Layers size={14} />}
                value={selectedFrameworkId}
                disabled={loadingFrameworks || frameworkOptions.length === 0}
                onChange={(e) => linkSelectedFramework(e.target.value)}
              >
                {frameworkOptions.length === 0 ? (
                  <option value="">No frameworks available</option>
                ) : (
                  frameworkOptions.map((framework) => (
                    <option
                      key={framework.id}
                      value={framework.id}
                      title={getFrameworkDisplayName(framework)}
                    >
                      {truncateFrameworkLabel(getFrameworkDisplayName(framework))}
                    </option>
                  ))
                )}
              </Select>
              {activeFramework && !activeFramework.is_system_default && (
                <button
                  type="button"
                  onClick={() => setFrameworkPendingDelete(activeFramework)}
                  disabled={deleteFrameworkMutation.isPending}
                  className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors hover:bg-[var(--ev-red-soft)] disabled:opacity-50"
                  style={{ borderColor: C.border, color: C.red }}
                  title="Remove this custom framework"
                  aria-label="Remove this custom framework"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </Field>
          <div className="text-xs pb-2" style={{ color: C.subtle }}>
            {isActiveSelection ? (
              <span style={{ color: C.green }}>Currently active for your workspace</span>
            ) : selectedFrameworkId ? (
              "Selecting a framework activates it immediately."
            ) : (
              `Aligned to your current role level: ${activeLevel}.`
            )}
          </div>
        </div>

        {activeFramework?.description?.trim() && (
          <p className="mt-3 text-xs leading-relaxed" style={{ color: C.slate }}>
            {activeFramework.description.trim()}
          </p>
        )}

        <div
          className="mt-5 grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-0 border rounded-md overflow-hidden"
          style={{ borderColor: C.border }}
        >
          <div className="border-b md:border-b-0 md:border-r p-2" style={{ borderColor: C.border }}>
            {frameworkTracks.length > 0 ? (
              <div className="space-y-0.5">
                {frameworkTracks.map((track) => {
                  const isSelected = activeTrack?.id === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => setSelectedTrackId(track.id)}
                      className="w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-colors"
                      style={{
                        background: isSelected ? C.primarySoft : "transparent",
                        color: isSelected ? C.primary : C.slate,
                      }}
                    >
                      {track.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-3 py-4 text-xs" style={{ color: C.subtle }}>
                No categories to preview yet.
              </div>
            )}
          </div>

          <div className="p-4 min-w-0">
            {activeTrack && activeTrack.levels.length > 0 ? (
              <div className="space-y-4">
                {activeTrack.levels.map((level) => (
                  <div key={`${activeTrack.id}-${level.rank}-${level.title}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {level.title !== "Expectations" && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-md border"
                          style={{
                            borderColor: C.border,
                            background: "var(--ev-muted)",
                            color: C.subtle,
                          }}
                        >
                          Level {level.rank}
                        </span>
                      )}
                      <h4 className="text-xs font-bold" style={{ color: C.navy }}>
                        {level.title}
                      </h4>
                    </div>
                    <div className="space-y-1.5">
                      {level.expectationsDescription
                        .split("\n")
                        .filter((line) => line.trim().length > 0)
                        .map((line, index) => (
                          <p
                            key={`${level.title}-${index}`}
                            className="text-xs leading-relaxed"
                            style={{ color: C.slate }}
                          >
                            {line}
                          </p>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs" style={{ color: C.subtle }}>
                Select a category on the left to review expectations.
              </div>
            )}
          </div>
        </div>
      </Card>

      <CustomCategoriesBuilder
        frameworkUserId={frameworkUserId}
        onSave={(payload) => saveFrameworkMutation.mutate(payload)}
        isSaving={saveFrameworkMutation.isPending}
      />

      <AnimatePresence>
        {frameworkPendingDelete && (
          <ConfirmDialog
            destructive
            title="Remove this framework?"
            description={`"${getFrameworkDisplayName(frameworkPendingDelete)}" will be permanently removed. If it is your active framework, your workspace switches back to the built-in default.`}
            confirmLabel="Remove framework"
            onCancel={() => setFrameworkPendingDelete(null)}
            onConfirm={() => {
              const target = frameworkPendingDelete;
              setFrameworkPendingDelete(null);
              deleteFrameworkMutation.mutate(target);
            }}
          />
        )}
      </AnimatePresence>

      <Card className="p-6">
        <div>
          <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
            Advanced import
          </h3>
          <p className="text-xs mt-1" style={{ color: C.subtle }}>
            Optional tools for career-matrix JSON or handbook text. Most teams can use Create custom
            framework above.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <GhostBtn
            onClick={() =>
              downloadBlob(
                "career-matrix-framework-template.json",
                JSON.stringify(SAMPLE_MATRIX_TEMPLATE, null, 2),
                "application/json",
              )
            }
          >
            <Download size={14} />
            Matrix JSON template
          </GhostBtn>
        </div>

        <div
          onClick={() => !parsing && inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            const dropped = event.dataTransfer.files?.[0];
            if (dropped) void importFrameworkJson(dropped);
          }}
          className="mt-3 rounded-md border border-dashed cursor-pointer transition-colors px-5 py-6 flex flex-col items-center justify-center text-center"
          style={{
            borderColor: dragOver ? C.primary : C.borderStrong,
            background: dragOver ? C.primarySoft : C.card,
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (selected) void importFrameworkJson(selected);
              event.target.value = "";
            }}
          />
          {parsing ? (
            <>
              <Loader2 size={22} className="animate-spin" style={{ color: C.primary }} />
              <div className="mt-2 text-sm font-semibold" style={{ color: C.navy }}>
                Validating and importing...
              </div>
            </>
          ) : (
            <>
              <CloudUpload size={24} style={{ color: C.primary }} />
              <div className="mt-2 text-sm font-semibold" style={{ color: C.navy }}>
                Drop JSON file or click to browse
              </div>
              <div className="text-xs mt-1" style={{ color: C.subtle }}>
                Accepts category JSON or junior/mid/senior matrix JSON
              </div>
            </>
          )}
        </div>

        {mismatch && (
          <div
            className="mt-4 p-3 rounded-md border flex gap-3"
            style={{ borderColor: "var(--ev-amber-line)", background: C.amberSoft }}
          >
            <AlertTriangle
              size={16}
              style={{ color: "var(--ev-amber-ink)" }}
              className="shrink-0 mt-0.5"
            />
            <div className="text-xs leading-relaxed" style={{ color: C.slate }}>
              Uploaded JSON did not match a supported structure. Download a template, align your
              content, and try again.
            </div>
          </div>
        )}

        <details className="mt-5 rounded-md border" style={{ borderColor: C.border }}>
          <summary
            className="cursor-pointer px-4 py-3 text-sm font-semibold"
            style={{ color: C.navy }}
          >
            Import from handbook text
          </summary>
          <div className="px-4 pb-4 border-t" style={{ borderColor: C.border }}>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: C.slate }}>
              Paste competency text from a handbook or wiki. Each competency becomes a category with
              its sub-skills, matching the built-in starter format. If your text includes a scale
              table (Weight / Level Name / Description), it is detected automatically.
            </p>
            <div className="mt-3">
              <Field label="Framework name">
                <Input
                  value={handbookName}
                  onChange={(e) => setHandbookName(e.target.value)}
                  placeholder="e.g. Engineering Competency Framework"
                />
              </Field>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your competencies, one per block, each with a name, a short description, and its sub-skills..."
              className="mt-3 w-full min-h-[140px] resize-y rounded-md border p-3 text-sm leading-relaxed outline-none"
              style={{ borderColor: C.border, color: C.navy }}
            />
            <div className="mt-3">
              <PrimaryBtn onClick={processRawTextIntoFramework} disabled={!rawText.trim()}>
                <ListChecks size={14} />
                Process text
              </PrimaryBtn>
            </div>

            {handbookPreview && (
              <div
                className="mt-4 rounded-md border p-3"
                style={{ borderColor: "var(--ev-accent-line)", background: C.primarySoft }}
              >
                <div className="text-sm font-semibold" style={{ color: C.navy }}>
                  Import preview ({handbookPreview.categories.length}{" "}
                  {handbookPreview.categories.length === 1 ? "competency" : "competencies"})
                </div>
                {handbookPreview.effectivenessScale &&
                  handbookPreview.effectivenessScale.length > 0 && (
                    <div className="mt-1 text-xs" style={{ color: C.slate }}>
                      Detected a {handbookPreview.effectivenessScale.length}-point effectiveness
                      scale.
                    </div>
                  )}
                <div
                  className="mt-2 max-h-56 overflow-y-auto text-xs space-y-2"
                  style={{ color: C.slate }}
                >
                  {handbookPreview.categories.map((category, categoryIndex) => (
                    <div key={`${category.name}-${categoryIndex}`}>
                      <div className="font-semibold" style={{ color: C.navy }}>
                        {category.name}{" "}
                        <span className="font-normal" style={{ color: C.subtle }}>
                          ({category.items.length})
                        </span>
                      </div>
                      {category.summary && (
                        <div className="italic" style={{ color: C.subtle }}>
                          {category.summary}
                        </div>
                      )}
                      <ul className="mt-1 space-y-1 pl-3 list-disc">
                        {category.items.map((item, index) => (
                          <li
                            key={`${category.name}-${index}`}
                            className="whitespace-pre-wrap leading-relaxed"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <PrimaryBtn
                    onClick={saveHandbookFramework}
                    disabled={saveFrameworkMutation.isPending || !frameworkUserId}
                  >
                    <Save size={14} />
                    {saveFrameworkMutation.isPending ? "Saving..." : "Save and activate"}
                  </PrimaryBtn>
                  <GhostBtn onClick={() => setHandbookPreview(null)}>Dismiss</GhostBtn>
                </div>
              </div>
            )}
          </div>
        </details>
      </Card>
    </div>
  );
}

function CustomCategoriesBuilder({
  frameworkUserId,
  onSave,
  isSaving,
}: {
  frameworkUserId: string;
  onSave: (payload: { name: string; matrix: unknown; description?: string }) => void;
  isSaving: boolean;
}) {
  const categoryInputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<CategoryFrameworkDraft>({
    categories: [{ name: "", items: [""] }],
  });
  const [frameworkName, setFrameworkName] = useState("My Custom Categories");
  const [importPreview, setImportPreview] = useState<CategoryFrameworkDraft | null>(null);

  const updateCategoryName = (index: number, name: string) => {
    setDraft((prev) => ({
      categories: prev.categories.map((category, i) =>
        i === index ? { ...category, name } : category,
      ),
    }));
  };

  const updateItem = (categoryIndex: number, itemIndex: number, value: string) => {
    setDraft((prev) => ({
      categories: prev.categories.map((category, i) => {
        if (i !== categoryIndex) return category;
        return {
          ...category,
          items: category.items.map((item, j) => (j === itemIndex ? value : item)),
        };
      }),
    }));
  };

  const addCategory = () => {
    setDraft((prev) => ({
      categories: [...prev.categories, { name: "", items: [""] }],
    }));
  };

  const removeCategory = (index: number) => {
    setDraft((prev) => ({
      categories: prev.categories.filter((_, i) => i !== index),
    }));
  };

  const addItem = (categoryIndex: number) => {
    setDraft((prev) => ({
      categories: prev.categories.map((category, i) =>
        i === categoryIndex ? { ...category, items: [...category.items, ""] } : category,
      ),
    }));
  };

  const removeItem = (categoryIndex: number, itemIndex: number) => {
    setDraft((prev) => ({
      categories: prev.categories.map((category, i) => {
        if (i !== categoryIndex) return category;
        return { ...category, items: category.items.filter((_, j) => j !== itemIndex) };
      }),
    }));
  };

  const importFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    try {
      const text = await file.text();
      if (lower.endsWith(".json")) {
        const parsed = JSON.parse(text) as unknown;
        const draftFromJson = parseCategoryJson(parsed);
        if (!draftFromJson) {
          toast.error("JSON must use a categories map with items arrays.");
          return;
        }
        setImportPreview(draftFromJson);
        return;
      }
      if (lower.endsWith(".csv")) {
        const draftFromCsv = parseCategoryCsv(text);
        if (!draftFromCsv) {
          toast.error("CSV must include category,subcategory rows.");
          return;
        }
        setImportPreview(draftFromCsv);
        return;
      }
      toast.error("Supported formats: JSON and CSV.");
    } catch {
      toast.error("Unable to parse the uploaded file.");
    }
  };

  const applyPreview = () => {
    if (!importPreview) return;
    setDraft(importPreview);
    setImportPreview(null);
    toast.success("Imported categories loaded into the form.");
  };

  const saveDraft = () => {
    if (!frameworkUserId) {
      toast.error("Sign in before saving custom categories.");
      return;
    }
    const matrix = draftToCategoryMatrix(draft);
    if (Object.keys(matrix.categories).length === 0) {
      toast.error("Add at least one category before saving.");
      return;
    }
    onSave({
      name: frameworkName.trim() || "Custom Categories",
      matrix,
      description: "Custom categories and subcategories for assessments.",
    });
  };

  return (
    <Card className="p-6">
      <div>
        <h3 className="text-base font-bold tracking-tight" style={{ color: C.navy }}>
          Create custom framework
        </h3>
        <p className="text-xs mt-1" style={{ color: C.subtle }}>
          Define assessment categories and expectations, then save to activate.
        </p>
      </div>

      <div className="mt-5">
        <Field label="Framework name">
          <Input
            value={frameworkName}
            onChange={(e) => setFrameworkName(e.target.value)}
            placeholder="My Custom Categories"
          />
        </Field>
      </div>

      <details className="mt-4 rounded-md border" style={{ borderColor: C.border }}>
        <summary
          className="cursor-pointer px-4 py-3 text-sm font-semibold"
          style={{ color: C.navy }}
        >
          Templates and file import
        </summary>
        <div className="px-4 pb-4 border-t space-y-3" style={{ borderColor: C.border }}>
          <p className="mt-3 text-xs" style={{ color: C.slate }}>
            Download a starter template, or import JSON/CSV into the form below before saving.
          </p>
          <div className="flex flex-wrap gap-2">
            <GhostBtn
              onClick={() =>
                downloadBlob(
                  "custom-categories-template.json",
                  JSON.stringify(SAMPLE_CATEGORY_FRAMEWORK_TEMPLATE, null, 2),
                  "application/json",
                )
              }
            >
              <Download size={14} />
              JSON template
            </GhostBtn>
            <GhostBtn
              onClick={() =>
                downloadBlob(
                  "custom-categories-template.csv",
                  SAMPLE_CATEGORY_CSV_TEMPLATE,
                  "text/csv",
                )
              }
            >
              <Download size={14} />
              CSV template
            </GhostBtn>
            <GhostBtn onClick={() => categoryInputRef.current?.click()}>
              <CloudUpload size={14} />
              Import JSON/CSV
            </GhostBtn>
            <input
              ref={categoryInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              className="hidden"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) void importFile(selected);
                event.target.value = "";
              }}
            />
          </div>
        </div>
      </details>

      {importPreview && (
        <div
          className="mt-4 rounded-md border p-3"
          style={{ borderColor: "var(--ev-accent-line)", background: C.primarySoft }}
        >
          <div className="text-sm font-semibold" style={{ color: C.navy }}>
            Import preview ({importPreview.categories.length} categories)
          </div>
          <div
            className="mt-2 max-h-48 overflow-y-auto text-xs space-y-2"
            style={{ color: C.slate }}
          >
            {importPreview.categories.map((category) => (
              <div key={category.name}>
                <div className="font-semibold" style={{ color: C.navy }}>
                  {category.name}
                </div>
                <ul className="mt-1 space-y-1 pl-3 list-disc">
                  {category.items.map((item, index) => (
                    <li
                      key={`${category.name}-${index}`}
                      className="whitespace-pre-wrap leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <PrimaryBtn onClick={applyPreview}>Use in form</PrimaryBtn>
            <GhostBtn onClick={() => setImportPreview(null)}>Dismiss</GhostBtn>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-4">
        {draft.categories.map((category, categoryIndex) => (
          <div
            key={`category-${categoryIndex}`}
            className="rounded-md border p-4 space-y-4"
            style={{ borderColor: C.border }}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Field label="Category">
                  <Input
                    value={category.name}
                    onChange={(e) => updateCategoryName(categoryIndex, e.target.value)}
                    placeholder="e.g. System Design, Analytical Thinking, Stakeholder Communication"
                  />
                </Field>
              </div>
              <button
                type="button"
                onClick={() => removeCategory(categoryIndex)}
                className="mt-6 p-2 rounded-lg hover:bg-[var(--ev-red-soft)] shrink-0"
                style={{ color: C.red }}
                aria-label="Remove category"
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold" style={{ color: C.subtle }}>
                Expectations
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: C.subtle }}>
                Use Enter for new lines. Start a line with - or • for bullets. Press Enter on a
                bullet line to continue the list.
              </p>
              {category.items.map((item, itemIndex) => (
                <div key={`item-${categoryIndex}-${itemIndex}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <textarea
                      value={item}
                      onChange={(e) => updateItem(categoryIndex, itemIndex, e.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" || event.shiftKey) return;
                        const textarea = event.currentTarget;
                        const cursor = textarea.selectionStart ?? item.length;
                        const before = item.slice(0, cursor);
                        const lineStart = before.lastIndexOf("\n") + 1;
                        const currentLine = before.slice(lineStart);
                        const bulletMatch = currentLine.match(/^(\s*(?:[-*•]|\d+\.)\s+)/);
                        if (!bulletMatch) return;
                        event.preventDefault();
                        const insert = `\n${bulletMatch[1]}`;
                        const next = `${item.slice(0, cursor)}${insert}${item.slice(cursor)}`;
                        updateItem(categoryIndex, itemIndex, next);
                        requestAnimationFrame(() => {
                          const pos = cursor + insert.length;
                          textarea.setSelectionRange(pos, pos);
                        });
                      }}
                      rows={4}
                      placeholder={
                        "Describe the expectation in full sentences, or use bullets:\n• Communicates progress clearly\n• Escalates blockers early"
                      }
                      className="w-full min-h-[96px] resize-y rounded-lg border bg-[var(--ev-muted)] px-3 py-2 text-sm leading-relaxed outline-none transition-all focus:bg-card focus:ring-2"
                      style={{ borderColor: C.border, color: C.navy }}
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
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = item.trimEnd();
                        const next = trimmed.length === 0 ? "• " : `${trimmed}\n• `;
                        updateItem(categoryIndex, itemIndex, next);
                      }}
                      className="text-[11px] font-semibold hover:underline"
                      style={{ color: C.primary }}
                    >
                      Insert bullet
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(categoryIndex, itemIndex)}
                    className="mt-1 p-2 rounded-lg hover:bg-[var(--ev-red-soft)] shrink-0"
                    style={{ color: C.red }}
                    aria-label="Remove expectation"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <GhostBtn onClick={() => addItem(categoryIndex)}>
                <Plus size={12} />
                Add expectation
              </GhostBtn>
            </div>
          </div>
        ))}
      </div>

      <div
        className="mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: C.border }}
      >
        <div className="flex flex-wrap gap-2">
          <GhostBtn onClick={addCategory}>
            <Plus size={14} />
            Add category
          </GhostBtn>
          <GhostBtn
            onClick={() =>
              downloadBlob("my-custom-categories.csv", categoryDraftToCsv(draft), "text/csv")
            }
          >
            <Download size={14} />
            Export CSV
          </GhostBtn>
        </div>
        <PrimaryBtn onClick={saveDraft} disabled={isSaving || !frameworkUserId}>
          <Save size={14} />
          {isSaving ? "Saving..." : "Save and activate"}
        </PrimaryBtn>
      </div>
    </Card>
  );
}
