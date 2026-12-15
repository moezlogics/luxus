/**
 * Price helpers shared by server and client code.
 *
 * Several cars were saved with 1.00 as a stand-in for "no weekly / monthly /
 * chauffeur price", which the old site rendered as "AED 1 / month". Any value
 * under MIN_REAL_PRICE is treated as "not offered" so it is never shown,
 * never sent to Google and never used in WhatsApp messages.
 */

export const MIN_REAL_PRICE = 10;

/** The UAE dirham is pegged to the US dollar at this fixed rate. */
export const AED_PER_USD = 3.6725;

export const CURRENCIES = ["AED", "USD"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

type Numeric = number | string | { toNumber(): number } | null | undefined;

export function num(value: Numeric): number | null {
  if (value === null || value === undefined) return null;
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : typeof value.toNumber === "function"
          ? value.toNumber()
          : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function realPrice(value: Numeric): number | null {
  const n = num(value);
  return n !== null && n >= MIN_REAL_PRICE ? n : null;
}

export type PricedCar = {
  baseDailyPrice: Numeric;
  baseWeeklyPrice?: Numeric;
  baseMonthlyPrice?: Numeric;
  chauffeurDailyPrice?: Numeric;
  hasChauffeur?: boolean;
};

export type CarPrices = {
  daily: number | null;
  weekly: number | null;
  monthly: number | null;
  chauffeur: number | null;
  /** Lowest per-day price across the offered periods (used for "from" labels). */
  fromPerDay: number | null;
};

export function carPrices(car: PricedCar): CarPrices {
  const daily = realPrice(car.baseDailyPrice);
  const weekly = realPrice(car.baseWeeklyPrice);
  const monthly = realPrice(car.baseMonthlyPrice);
  // A real chauffeur price means the car is offered with a driver, even when
  // the old "has chauffeur" toggle was never switched on.
  const chauffeur = realPrice(car.chauffeurDailyPrice);
  const perDay = [daily, weekly ? weekly / 7 : null, monthly ? monthly / 30 : null].filter(
    (v): v is number => v !== null,
  );
  return {
    daily,
    weekly,
    monthly,
    chauffeur,
    fromPerDay: perDay.length ? Math.round(Math.min(...perDay)) : null,
  };
}

/** Problems an admin should fix; shown in the admin car list. */
export function priceIssues(car: PricedCar): string[] {
  const issues: string[] = [];
  const d = num(car.baseDailyPrice);
  const w = num(car.baseWeeklyPrice);
  const m = num(car.baseMonthlyPrice);
  const c = num(car.chauffeurDailyPrice);
  if (d === null || d < MIN_REAL_PRICE) issues.push("Daily price missing");
  if (w !== null && w > 0 && w < MIN_REAL_PRICE) issues.push(`Weekly price is ${w} (placeholder)`);
  if (m !== null && m > 0 && m < MIN_REAL_PRICE) issues.push(`Monthly price is ${m} (placeholder)`);
  if (c !== null && c > 0 && c < MIN_REAL_PRICE) issues.push(`Chauffeur price is ${c} (placeholder)`);
  const rd = realPrice(d);
  const rw = realPrice(w);
  const rm = realPrice(m);
  if (rd && rw && rw > rd * 7) issues.push("Weekly costs more than 7 daily rentals");
  if (rd && rw && rw < rd * 2) issues.push("Weekly is less than 2 days' price");
  if (rw && rm && rm > (rw / 7) * 31) issues.push("Monthly costs more than the weekly rate");
  if (rd && rm && rm < rd * 4) issues.push("Monthly is less than 4 days' price");
  return issues;
}

export function convert(aed: number, currency: CurrencyCode): number {
  return currency === "USD" ? aed / AED_PER_USD : aed;
}

export function formatMoney(aed: number, currency: CurrencyCode = "AED", locale: "en" | "ar" = "en"): string {
  const value = Math.round(convert(aed, currency));
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE", {
    maximumFractionDigits: 0,
  }).format(value);
  if (currency === "USD") return `$${n}`;
  return locale === "ar" ? `${n} درهم` : `AED ${n}`;
}
