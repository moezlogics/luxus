import type { CarFilters, CarSort } from "@/lib/queries/catalog";

export type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: CarSort[] = ["recommended", "price-asc", "price-desc", "newest"];
const SEATS = [2, 4, 5, 7];
const PRICES = [300, 500, 1000, 2000, 3000, 5000];

export function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export function pageParam(sp: SearchParams): number {
  const n = parseInt(one(sp.page), 10);
  return Number.isFinite(n) && n > 1 ? Math.min(n, 500) : 1;
}

/**
 * Turn /cars query parameters into safe filters. Unknown values are dropped
 * instead of producing empty pages, so stale or hand-edited links still work.
 */
export function parseCarSearch(sp: SearchParams, known: { brands: string[]; types: string[] }) {
  const q = one(sp.q).slice(0, 60);
  const brand = known.brands.includes(one(sp.brand)) ? one(sp.brand) : "";
  const type = known.types.includes(one(sp.type)) ? one(sp.type) : "";
  const seatsN = parseInt(one(sp.seats), 10);
  const seats = SEATS.includes(seatsN) ? seatsN : undefined;
  const priceN = parseInt(one(sp.maxPrice), 10);
  const maxPrice = PRICES.includes(priceN) ? priceN : undefined;
  const driver = one(sp.driver) === "1";
  const sortRaw = one(sp.sort) as CarSort;
  const sort = SORTS.includes(sortRaw) ? sortRaw : "recommended";
  const page = pageParam(sp);

  const filters: CarFilters = { q: q || undefined, brand: brand || undefined, type: type || undefined, seats, maxPrice, driver, sort, page };
  const refined = !!(q || brand || type || seats || maxPrice || driver || sort !== "recommended");
  return {
    filters,
    refined,
    values: {
      q,
      brand,
      type,
      seats: seats ? String(seats) : "",
      maxPrice: maxPrice ? String(maxPrice) : "",
      driver,
      sort,
    },
  };
}

/** Query object for a /cars link, dropping empty values and the page. */
export function carsQuery(values: Record<string, string | boolean | undefined>, override: Record<string, string> = {}) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries({ ...values, ...override })) {
    if (v === true) out[k] = "1";
    else if (typeof v === "string" && v && !(k === "sort" && v === "recommended")) out[k] = v;
  }
  delete out.page;
  return out;
}
