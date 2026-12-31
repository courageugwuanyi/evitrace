import { describe, expect, it, vi } from "vitest";
import { fetchAllRows } from "../fetch-all-rows";

describe("fetchAllRows", () => {
  it("fetches all batches past 1,000 rows until a short batch is returned", async () => {
    const totalRows = 1230;
    const all = Array.from({ length: totalRows }, (_, index) => ({ id: `row-${index}` }));

    const fetchBatch = vi.fn(async (from: number, to: number) => ({
      data: all.slice(from, to + 1),
      error: null,
    }));

    const rows = await fetchAllRows(fetchBatch, 500);

    expect(rows).toHaveLength(totalRows);
    expect(rows[0].id).toBe("row-0");
    expect(rows[totalRows - 1].id).toBe(`row-${totalRows - 1}`);
    expect(fetchBatch).toHaveBeenCalledTimes(3);
    expect(fetchBatch).toHaveBeenNthCalledWith(1, 0, 499);
    expect(fetchBatch).toHaveBeenNthCalledWith(2, 500, 999);
    expect(fetchBatch).toHaveBeenNthCalledWith(3, 1000, 1499);
  });

  it("throws when a batch returns an error", async () => {
    const error = new Error("Database timeout");
    const fetchBatch = vi.fn(async () => ({ data: null, error }));

    await expect(fetchAllRows(fetchBatch, 500)).rejects.toThrow("Database timeout");
  });
});
