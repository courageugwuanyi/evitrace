export const DEFAULT_FETCH_BATCH_SIZE = 500;
const MAX_FETCH_BATCHES = 200;

export type BatchResult<T> = {
  data: T[] | null;
  error: unknown;
};

/**
 * Fetches all matching rows in `.range()` batches so queries are not silently
 * truncated by PostgREST's `max_rows` limit. Callers must include a deterministic
 * final sort column (such as `id`) to avoid skipped or duplicated rows across pages.
 */
export async function fetchAllRows<T>(
  fetchBatch: (from: number, to: number) => PromiseLike<BatchResult<T>>,
  batchSize = DEFAULT_FETCH_BATCH_SIZE,
): Promise<T[]> {
  const safeBatchSize = Math.max(1, batchSize);
  const allRows: T[] = [];

  for (let batchIndex = 0; batchIndex < MAX_FETCH_BATCHES; batchIndex += 1) {
    const from = batchIndex * safeBatchSize;
    const to = from + safeBatchSize - 1;
    const { data, error } = await fetchBatch(from, to);
    if (error) throw error;

    const batch = data ?? [];
    allRows.push(...batch);

    if (batch.length < safeBatchSize) {
      break;
    }
  }

  return allRows;
}
