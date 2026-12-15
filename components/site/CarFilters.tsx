"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { formatMoney } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCurrency } from "./currency";
import { Sheet } from "./sheet";

export const PRICE_STEPS = [300, 500, 1000, 2000, 3000, 5000] as const;
export const SEAT_STEPS = [2, 4, 5, 7] as const;
export const SORTS = ["recommended", "price-asc", "price-desc", "newest"] as const;

export type FilterValues = {
  q: string;
  brand: string;
  type: string;
  seats: string;
  maxPrice: string;
  driver: boolean;
  sort: string;
};

type Option = { value: string; label: string };

function toQuery(v: FilterValues): string {
  const p = new URLSearchParams();
  if (v.q.trim()) p.set("q", v.q.trim());
  if (v.type) p.set("type", v.type);
  if (v.brand) p.set("brand", v.brand);
  if (v.seats) p.set("seats", v.seats);
  if (v.maxPrice) p.set("maxPrice", v.maxPrice);
  if (v.driver) p.set("driver", "1");
  if (v.sort && v.sort !== "recommended") p.set("sort", v.sort);
  const s = p.toString();
  return s ? `?${s}` : "";
}

const selectCls =
  "h-12 w-full appearance-none rounded-2xl bg-surface pe-10 ps-4 text-[15px] font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/30";

/** Quick filter chip: tap to switch on, tap again to switch off. */
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors",
        on ? "bg-highlight text-ink ring-1 ring-brand/30" : "bg-white text-ink ring-1 ring-line hover:ring-ink/25",
      )}
    >
      {on && <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden />}
      {children}
    </button>
  );
}

export function CarFilters({
  brands,
  initial,
  typeNav,
  resultLabel,
  refined,
}: {
  brands: { slug: string; name: string; count: number }[];
  initial: FilterValues;
  /** Car type links, shown under the search. */
  typeNav?: React.ReactNode;
  /** "24 cars", "Results for …" */
  resultLabel: React.ReactNode;
  refined: boolean;
}) {
  const t = useTranslations("cars");
  const locale = useLocale() as "en" | "ar";
  const { currency } = useCurrency();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterValues>(initial);
  const [q, setQ] = useState(initial.q);

  const go = useCallback(
    (v: FilterValues) => startTransition(() => router.push(`${pathname}${toQuery(v)}`, { scroll: false })),
    [pathname, router],
  );

  const brandOptions: Option[] = useMemo(
    () => [{ value: "", label: t("anyBrand") }, ...brands.map((b) => ({ value: b.slug, label: `${b.name} (${b.count})` }))],
    [brands, t],
  );
  const seatOptions: Option[] = [
    { value: "", label: t("anySeats") },
    ...SEAT_STEPS.map((s) => ({ value: String(s), label: t("seatsMin", { count: s }) })),
  ];
  const priceOptions: Option[] = [
    { value: "", label: t("anyPrice") },
    ...PRICE_STEPS.map((p) => ({ value: String(p), label: t("upTo", { price: formatMoney(p, currency, locale) }) })),
  ];
  const sortOptions: Option[] = [
    { value: "recommended", label: t("sortRecommended") },
    { value: "price-asc", label: t("sortPriceAsc") },
    { value: "price-desc", label: t("sortPriceDesc") },
    { value: "newest", label: t("sortNewest") },
  ];

  const activeCount = [initial.brand, initial.seats, initial.maxPrice, initial.driver ? "1" : ""].filter(Boolean).length;
  const current = { ...initial, q };

  const field = (label: string, name: keyof FilterValues, options: Option[], value: string, onChange: (v: string) => void) => (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-steel">{label}</span>
      <span className="relative block">
        <select name={name} value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" aria-hidden />
      </span>
    </label>
  );

  return (
    <div className={cn("transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <form
        role="search"
        className="flex h-14 items-center gap-2 rounded-full bg-white pe-1.5 ps-5 shadow-[0_16px_40px_-28px_rgb(23_25_28/0.4)] ring-1 ring-line focus-within:ring-2 focus-within:ring-brand/30"
        onSubmit={(e) => {
          e.preventDefault();
          go(current);
        }}
      >
        <Search className="h-5 w-5 shrink-0 text-ink" aria-hidden />
        <label htmlFor="cars-q" className="sr-only">
          {t("searchLabel")}
        </label>
        <input
          id="cars-q"
          name="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
          placeholder={t("searchLabel")}
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-ink placeholder:font-medium placeholder:text-steel/70 focus:outline-none"
        />
        <button
          type="submit"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-asphalt text-white transition-opacity hover:opacity-90"
          aria-label={t("searchLabel")}
        >
          <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
      </form>

      {typeNav}

      <div className="no-scrollbar -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0">
        <button
          type="button"
          onClick={() => {
            setDraft(initial);
            setOpen(true);
          }}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-asphalt px-4 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
          aria-haspopup="dialog"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {t("filters")}
          {activeCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-highlight px-1.5 text-[12px] font-bold text-ink tabular">
              {activeCount}
            </span>
          )}
        </button>
        <Toggle on={initial.driver} onClick={() => go({ ...current, driver: !initial.driver })}>
          {t("quickDriver")}
        </Toggle>
        <Toggle on={initial.maxPrice === "500"} onClick={() => go({ ...current, maxPrice: initial.maxPrice === "500" ? "" : "500" })}>
          {t("quickBudget", { price: formatMoney(500, currency, locale) })}
        </Toggle>
        <Toggle on={initial.seats === "7"} onClick={() => go({ ...current, seats: initial.seats === "7" ? "" : "7" })}>
          {t("quickSeats")}
        </Toggle>
        {brands.length > 0 && (
          <span className="relative hidden shrink-0 md:block">
            <select
              aria-label={t("brand")}
              value={initial.brand}
              onChange={(e) => go({ ...current, brand: e.target.value })}
              className={cn(
                "h-10 appearance-none rounded-full pe-9 ps-4 text-[14px] font-semibold text-ink ring-1 focus:outline-none",
                initial.brand ? "bg-highlight ring-brand/30" : "bg-white ring-line",
              )}
            >
              {brandOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" aria-hidden />
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3" aria-live="polite">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-steel">
          {resultLabel}
          {refined && (
            <a href={pathname} className="text-[14px] font-bold text-brand underline-offset-4 hover:underline">
              {t("clearFilters")}
            </a>
          )}
        </div>
        <label className="flex shrink-0 items-center gap-2 text-[14px] text-steel">
          <span className="max-sm:sr-only">{t("sort")}</span>
          <span className="relative">
            <select
              value={initial.sort || "recommended"}
              onChange={(e) => go({ ...current, sort: e.target.value })}
              className="h-10 appearance-none rounded-full bg-white pe-9 ps-4 text-[14px] font-bold text-ink ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" aria-hidden />
          </span>
        </label>
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("filters")}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...initial, brand: "", seats: "", maxPrice: "", driver: false, sort: "recommended" })}
              className="h-12 rounded-full px-5 text-[15px] font-bold text-ink hover:bg-surface"
            >
              {t("clearFilters")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                go({ ...draft, q });
              }}
              className="h-12 flex-1 rounded-full bg-asphalt text-[15px] font-bold text-white"
            >
              {t("showResults")}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {field(t("brand"), "brand", brandOptions, draft.brand, (v) => setDraft({ ...draft, brand: v }))}
          {field(t("maxPrice"), "maxPrice", priceOptions, draft.maxPrice, (v) => setDraft({ ...draft, maxPrice: v }))}
          {field(t("seats"), "seats", seatOptions, draft.seats, (v) => setDraft({ ...draft, seats: v }))}
          {field(t("sort"), "sort", sortOptions, draft.sort || "recommended", (v) => setDraft({ ...draft, sort: v }))}
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-surface px-4 py-3.5 text-[15px] font-semibold text-ink">
            {t("withDriverOnly")}
            <input
              type="checkbox"
              checked={draft.driver}
              onChange={(e) => setDraft({ ...draft, driver: e.target.checked })}
              className="h-5 w-5 accent-[hsl(var(--brand))]"
            />
          </label>
        </div>
      </Sheet>
    </div>
  );
}
