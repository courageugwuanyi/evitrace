export type CategoryFrameworkDraft = {
  categories: Array<{
    name: string;
    items: string[];
  }>;
};

export type CategoryFrameworkMatrix = {
  categories: Record<string, { items: string[] }>;
};

export const SAMPLE_CATEGORY_FRAMEWORK_TEMPLATE: CategoryFrameworkMatrix = {
  categories: {
    "Analytical Thinking": {
      items: [
        "Analyses complex situations, breaking each into its constituent parts.",
        "Identifies patterns and root causes from incomplete data.",
        "Makes sound decisions under uncertainty.",
      ],
    },
    "System Design": {
      items: [
        "Designs systems with observability and operational maturity in mind.",
        "Balances trade-offs between simplicity, scalability, and reliability.",
        "Documents architecture decisions clearly.",
      ],
    },
  },
};

export const SAMPLE_CATEGORY_CSV_TEMPLATE = `category,subcategory
Analytical Thinking,Analyses complex situations, breaking each into its constituent parts.
Analytical Thinking,Identifies patterns and root causes from incomplete data.
System Design,Designs systems with observability and operational maturity in mind.
System Design,Balances trade-offs between simplicity, scalability, and reliability.
`;

export const draftToCategoryMatrix = (draft: CategoryFrameworkDraft): CategoryFrameworkMatrix => {
  const categories: Record<string, { items: string[] }> = {};
  for (const entry of draft.categories) {
    const name = entry.name.trim();
    if (!name) continue;
    const items = entry.items.map((item) => item.trim()).filter(Boolean);
    categories[name] = { items };
  }
  return { categories };
};

export const parseCategoryCsv = (text: string): CategoryFrameworkDraft | null => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const rows = lines[0].toLowerCase().includes("category") ? lines.slice(1) : lines;
  const byCategory = new Map<string, string[]>();

  for (const row of rows) {
    const commaIndex = row.indexOf(",");
    if (commaIndex <= 0) continue;
    const category = row.slice(0, commaIndex).trim().replace(/^"|"$/g, "");
    const subcategory = row.slice(commaIndex + 1).trim().replace(/^"|"$/g, "");
    if (!category || !subcategory) continue;
    const existing = byCategory.get(category) ?? [];
    existing.push(subcategory);
    byCategory.set(category, existing);
  }

  if (byCategory.size === 0) return null;
  return {
    categories: Array.from(byCategory.entries()).map(([name, items]) => ({ name, items })),
  };
};

export const parseCategoryJson = (value: unknown): CategoryFrameworkDraft | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;

  if (record.categories && typeof record.categories === "object" && !Array.isArray(record.categories)) {
    const categories: CategoryFrameworkDraft["categories"] = [];
    for (const [name, payload] of Object.entries(record.categories as Record<string, unknown>)) {
      if (Array.isArray(payload)) {
        categories.push({
          name,
          items: payload.filter((item): item is string => typeof item === "string"),
        });
        continue;
      }
      if (payload && typeof payload === "object") {
        const items = (payload as { items?: unknown }).items;
        categories.push({
          name,
          items: Array.isArray(items)
            ? items.filter((item): item is string => typeof item === "string")
            : [],
        });
      }
    }
    return categories.length > 0 ? { categories } : null;
  }

  return null;
};

// ---------------------------------------------------------------------------
// Handbook text import
//
// Parses competency handbook / wiki text into the same category shape used by
// the built-in "Mid-level engineer starter skills" framework: each competency
// becomes a category with a short summary and a list of sub-skills. Optionally
// captures a leading effectiveness scale table (Weight / Level Name / Description).
// ---------------------------------------------------------------------------

export type HandbookCategory = {
  name: string;
  summary: string;
  items: string[];
};

export type ParsedHandbook = {
  categories: HandbookCategory[];
  effectivenessScale?: Array<{ value: number; label: string }>;
};

export type HandbookMatrix = {
  categories: Record<string, { summary?: string; items: string[] }>;
  effectiveness_scale?: Array<{ value: number; label: string }>;
};

const isCompetenciesMarker = (line: string): boolean =>
  /^competenc(?:y|ies)$/i.test(line.trim());

// A short, title-like line (a heading) as opposed to a full sentence or bullet.
const looksLikeHeading = (line: string): boolean => {
  const value = line.trim();
  if (!value) return false;
  if (/[.:!?]$/.test(value)) return false; // sentences/summaries end with punctuation
  if (/^[-*•\u2022]/.test(value)) return false; // bullet lines
  if (/^\d+[.)]?$/.test(value)) return false; // pure number rows
  return value.split(/\s+/).length <= 8;
};

// Pulls a leading "Weight / Level Name / Description" scale table off the top of
// the pasted text. Returns the parsed scale (if any) and the index where the
// competency content starts.
const extractEffectivenessScale = (
  lines: string[],
): { scale?: Array<{ value: number; label: string }>; restStart: number } => {
  const lower = lines.map((line) => line.toLowerCase());
  const weightIdx = lower.indexOf("weight");
  if (weightIdx === -1) return { restStart: 0 };
  const levelNameIdx = lower.indexOf("level name", weightIdx);
  const descriptionIdx = lower.indexOf("description", weightIdx);
  if (levelNameIdx === -1 || descriptionIdx === -1) return { restStart: 0 };

  const headerEnd = Math.max(weightIdx, levelNameIdx, descriptionIdx);
  const scale: Array<{ value: number; label: string }> = [];
  let cursor = headerEnd + 1;

  // Rows look like: <number>, <label>, <description> (each on its own line).
  while (cursor + 1 < lines.length && /^\d+$/.test(lines[cursor])) {
    const value = Number.parseInt(lines[cursor], 10);
    const label = lines[cursor + 1]?.trim() ?? "";
    let next = cursor + 2;
    // Consume an optional description line (anything that is not the next number).
    if (next < lines.length && !/^\d+$/.test(lines[next])) {
      next += 1;
    }
    if (label) scale.push({ value, label });
    cursor = next;
  }

  return scale.length > 0 ? { scale, restStart: cursor } : { restStart: 0 };
};

export const parseHandbookText = (rawText: string): ParsedHandbook | null => {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return null;

  const { scale, restStart } = extractEffectivenessScale(lines);
  const body = lines.slice(restStart);
  if (body.length === 0) return null;

  const categories: HandbookCategory[] = [];
  const markerIndexes: number[] = [];
  body.forEach((line, index) => {
    if (isCompetenciesMarker(line)) markerIndexes.push(index);
  });

  if (markerIndexes.length > 0) {
    // Structured format: each competency is <name> [<summary>] "Competencies" <items...>
    const blocks = markerIndexes.map((markerIdx) => {
      const summaryLooksHeading = looksLikeHeading(body[markerIdx - 1] ?? "");
      const nameLooksHeading = looksLikeHeading(body[markerIdx - 2] ?? "");
      // Two-line header (name + summary) is the common case. If only one heading
      // sits directly above the marker, treat it as a name with no summary.
      if (summaryLooksHeading && !nameLooksHeading) {
        return { markerIdx, nameIdx: markerIdx - 1, summaryIdx: -1 };
      }
      return { markerIdx, nameIdx: markerIdx - 2, summaryIdx: markerIdx - 1 };
    });

    blocks.forEach((block, index) => {
      const name = (body[block.nameIdx] ?? "").trim();
      if (!name) return;
      const summary = block.summaryIdx >= 0 ? (body[block.summaryIdx] ?? "").trim() : "";
      const itemsEnd =
        index + 1 < blocks.length ? blocks[index + 1].nameIdx : body.length;
      const items = body
        .slice(block.markerIdx + 1, itemsEnd)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !isCompetenciesMarker(line));
      categories.push({ name, summary, items });
    });
  } else {
    // Fallback: infer categories from heading lines followed by sentence/bullet lines.
    let current: HandbookCategory | null = null;
    for (const line of body) {
      if (looksLikeHeading(line)) {
        if (current) categories.push(current);
        current = { name: line, summary: "", items: [] };
        continue;
      }
      if (!current) {
        current = { name: line, summary: "", items: [] };
        continue;
      }
      if (!current.summary && current.items.length === 0) {
        current.summary = line;
      } else {
        current.items.push(line);
      }
    }
    if (current) categories.push(current);
  }

  const cleaned = categories.filter(
    (category) => category.name.trim().length > 0 && (category.summary || category.items.length > 0),
  );
  if (cleaned.length === 0) return null;

  return scale ? { categories: cleaned, effectivenessScale: scale } : { categories: cleaned };
};

export const handbookToMatrix = (parsed: ParsedHandbook): HandbookMatrix => {
  const categories: HandbookMatrix["categories"] = {};
  for (const category of parsed.categories) {
    const name = category.name.trim();
    if (!name) continue;
    const summary = category.summary.trim();
    const items = category.items.map((item) => item.trim()).filter(Boolean);
    categories[name] = summary ? { summary, items } : { items };
  }
  const matrix: HandbookMatrix = { categories };
  if (parsed.effectivenessScale && parsed.effectivenessScale.length > 0) {
    matrix.effectiveness_scale = parsed.effectivenessScale;
  }
  return matrix;
};

export const categoryDraftToCsv = (draft: CategoryFrameworkDraft): string => {
  const lines = ["category,subcategory"];
  for (const category of draft.categories) {
    for (const item of category.items) {
      const safeCategory = `"${category.name.replace(/"/g, '""')}"`;
      const safeItem = `"${item.replace(/"/g, '""')}"`;
      lines.push(`${safeCategory},${safeItem}`);
    }
  }
  return `${lines.join("\n")}\n`;
};
