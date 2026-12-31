import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type UsePaginationOptions = {
  initialPageSize: number;
  resetKey?: unknown;
};

export type UsePaginationResult<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  pageItems: T[];
  setPage: (nextPage: number) => void;
  setPageSize: (nextPageSize: number) => void;
  jumpToItem: (predicate: (item: T) => boolean) => boolean;
};

export function computePaginationMeta(totalItems: number, page: number, pageSize: number) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * safePageSize + 1;
  const endIndex = Math.min(totalItems, safePage * safePageSize);
  return {
    page: safePage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
  };
}

export function slicePageItems<T>(items: readonly T[], page: number, pageSize: number): T[] {
  const meta = computePaginationMeta(items.length, page, pageSize);
  const start = (meta.page - 1) * meta.pageSize;
  return items.slice(start, start + meta.pageSize);
}

export function findItemPage<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
  pageSize: number,
): number | null {
  const index = items.findIndex(predicate);
  if (index === -1) return null;
  return Math.floor(index / Math.max(1, pageSize)) + 1;
}

export function usePagination<T>(
  items: readonly T[],
  { initialPageSize, resetKey }: UsePaginationOptions,
): UsePaginationResult<T> {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(Math.max(1, initialPageSize));
  const previousResetKeyRef = useRef(resetKey);

  const meta = computePaginationMeta(items.length, page, pageSize);

  useEffect(() => {
    if (previousResetKeyRef.current !== resetKey) {
      previousResetKeyRef.current = resetKey;
      setPageState(1);
    }
  }, [resetKey]);

  useEffect(() => {
    if (page !== meta.page) {
      setPageState(meta.page);
    }
  }, [page, meta.page]);

  const setPage = useCallback(
    (nextPage: number) => {
      setPageState(Math.min(Math.max(1, nextPage), meta.totalPages));
    },
    [meta.totalPages],
  );

  const setPageSize = useCallback((nextPageSize: number) => {
    setPageSizeState(Math.max(1, nextPageSize));
    setPageState(1);
  }, []);

  const jumpToItem = useCallback(
    (predicate: (item: T) => boolean) => {
      const targetPage = findItemPage(items, predicate, pageSize);
      if (targetPage === null) return false;
      setPageState(targetPage);
      return true;
    },
    [items, pageSize],
  );

  const pageItems = useMemo(
    () => slicePageItems(items, meta.page, meta.pageSize),
    [items, meta.page, meta.pageSize],
  );

  return {
    ...meta,
    pageItems,
    setPage,
    setPageSize,
    jumpToItem,
  };
}
