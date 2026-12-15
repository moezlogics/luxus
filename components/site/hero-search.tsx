"use client";

import { ChevronDown, Search, Shapes, Wallet } from "lucide-react";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };
type Labels = Record<"searchCar" | "searchPlaceholder" | "searchType" | "anyType" | "searchBudget" | "anyBudget" | "searchCars", string>;

/**
 * The homepage search: model or brand, type and daily budget. A plain GET
 * form to /cars, so it works before JavaScript loads; with JavaScript the
 * empty fields are left out of the URL.
 */
export function HeroSearch({
  types,
  budgets,
  labels,
  className,
}: {
  types: Option[];
  budgets: Option[];
  labels: Labels;
  className?: string;
}) {
  const t = (key: keyof Labels) => labels[key];
  const router = useRouter();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const query: Record<string, string> = {};
    for (const [k, v] of data.entries()) {
      const value = String(v).trim();
      if (value) query[k] = value;
    }
    router.push({ pathname: "/cars", query });
  };

  const field = "relative flex min-w-0 items-center gap-3 rounded-[20px] bg-surface px-4 transition-colors focus-within:bg-white focus-within:ring-2 focus-within:ring-brand/30";
  const icon = "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-ink ring-1 ring-line";
  const label = "block text-[12px] font-bold text-steel";
  const select = "w-full cursor-pointer appearance-none bg-transparent pe-6 text-[16px] font-semibold text-ink focus:outline-none";

  return (
    <form
      action="/cars"
      method="get"
      role="search"
      onSubmit={onSubmit}
      className={cn(
        "rounded-[28px] bg-white p-2 shadow-[0_24px_60px_-30px_rgb(23_25_28/0.35)] ring-1 ring-line",
        "grid gap-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-stretch",
        className,
      )}
    >
      <label className={cn(field, "h-[68px]")}>
        <span className={icon}>
          <Search className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>{t("searchCar")}</span>
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={t("searchPlaceholder")}
            className="w-full bg-transparent text-[16px] font-semibold text-ink placeholder:font-medium placeholder:text-steel/70 focus:outline-none"
          />
        </span>
      </label>

      <div className="grid grid-cols-2 gap-2 lg:contents">
        <label className={cn(field, "h-[68px]")}>
          <span className={cn(icon, "max-sm:hidden")}>
            <Shapes className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className={label}>{t("searchType")}</span>
            <select name="type" defaultValue="" className={select}>
              <option value="">{t("anyType")}</option>
              {types.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" aria-hidden />
        </label>

        <label className={cn(field, "h-[68px]")}>
          <span className={cn(icon, "max-sm:hidden")}>
            <Wallet className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className={label}>{t("searchBudget")}</span>
            <select name="maxPrice" defaultValue="" className={select}>
              <option value="">{t("anyBudget")}</option>
              {budgets.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" aria-hidden />
        </label>
      </div>

      <button
        type="submit"
        className="inline-flex h-14 items-center justify-center gap-2 rounded-[20px] bg-brand px-7 text-[16px] font-bold text-brand-foreground transition-opacity hover:opacity-90 lg:h-auto"
      >
        <Search className="h-5 w-5" aria-hidden />
        {t("searchCars")}
      </button>
    </form>
  );
}
