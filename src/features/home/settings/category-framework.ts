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
