/**
 * Values read through `unstable_cache` are JSON round-tripped, so a Prisma
 * DateTime arrives as an ISO string on cache hits. Normalise before use.
 */
export function asDate(value: Date | string | number | null | undefined): Date {
  if (value instanceof Date) return value;
  if (value === null || value === undefined) return new Date(0);
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date(0) : d;
}
