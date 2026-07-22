/**
 * Per-user sample row IDs.
 *
 * Sample/educational rows (evidence, objectives, knowledge) share fixed base
 * UUIDs across the codebase. Those rows are inserted per user with `user_id`,
 * but `id` is a global primary key, so seeding a fixed UUID only ever succeeds
 * for the very first account in the whole database. Every later user's insert
 * silently no-ops (upsert `ignoreDuplicates`) or fails with a primary-key
 * violation, so they never get any sample content even with the toggles on.
 *
 * Deriving a stable, per-user UUID from the base UUID and the owner's id fixes
 * this: each user seeds and reads their own copy, and re-seeding stays
 * idempotent because the derivation is deterministic.
 */

const HEX32 = /^[0-9a-f]{32}$/;

function toHex32(uuid: string): string | null {
  const clean = uuid.replace(/-/g, "").toLowerCase();
  return HEX32.test(clean) ? clean : null;
}

function formatUuid(hex32: string): string {
  return [
    hex32.slice(0, 8),
    hex32.slice(8, 12),
    hex32.slice(12, 16),
    hex32.slice(16, 20),
    hex32.slice(20, 32),
  ].join("-");
}

/**
 * Derive a deterministic, per-owner UUID from a fixed base sample UUID.
 *
 * XORing the two UUIDs nibble-by-nibble is injective for a fixed base, so
 * different owners always map to different IDs (no cross-user collisions) and
 * the same owner always maps to the same ID (idempotent seeding). Falls back to
 * the base ID if either value is not a UUID.
 */
export function deriveSampleRowId(baseId: string, ownerId: string): string {
  const base = toHex32(baseId);
  const owner = toHex32(ownerId);
  if (!base || !owner) return baseId;
  let out = "";
  for (let i = 0; i < 32; i += 1) {
    out += (parseInt(base[i], 16) ^ parseInt(owner[i], 16)).toString(16);
  }
  return formatUuid(out);
}
