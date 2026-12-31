import { describe, expect, it } from "vitest";
import { computePaginationMeta, findItemPage, slicePageItems } from "../use-pagination";

describe("pagination helpers", () => {
  const makeItems = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ id: `item-${index + 1}` }));

  it("computes page metadata and slices items accurately", () => {
    const items = makeItems(60);

    const first = computePaginationMeta(items.length, 1, 25);
    expect(first).toEqual({
      page: 1,
      pageSize: 25,
      totalItems: 60,
      totalPages: 3,
      startIndex: 1,
      endIndex: 25,
    });
    const firstSlice = slicePageItems(items, 1, 25);
    expect(firstSlice).toHaveLength(25);
    expect(firstSlice[0].id).toBe("item-1");

    const last = computePaginationMeta(items.length, 3, 25);
    expect(last.startIndex).toBe(51);
    expect(last.endIndex).toBe(60);
    const lastSlice = slicePageItems(items, 3, 25);
    expect(lastSlice).toHaveLength(10);
    expect(lastSlice[0].id).toBe("item-51");
  });

  it("clamps out-of-range pages when items shrink or are empty", () => {
    const shrunk = computePaginationMeta(15, 3, 10);
    expect(shrunk.totalPages).toBe(2);
    expect(shrunk.page).toBe(2);
    expect(shrunk.startIndex).toBe(11);
    expect(shrunk.endIndex).toBe(15);

    const empty = computePaginationMeta(0, 2, 10);
    expect(empty.totalPages).toBe(1);
    expect(empty.page).toBe(1);
    expect(empty.startIndex).toBe(0);
    expect(empty.endIndex).toBe(0);
  });

  it("finds the page containing a target item", () => {
    const items = makeItems(60);
    expect(findItemPage(items, (item) => item.id === "item-1", 25)).toBe(1);
    expect(findItemPage(items, (item) => item.id === "item-26", 25)).toBe(2);
    expect(findItemPage(items, (item) => item.id === "item-52", 25)).toBe(3);
    expect(findItemPage(items, (item) => item.id === "missing", 25)).toBeNull();
  });
});
