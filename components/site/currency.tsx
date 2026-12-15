"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CURRENCIES, formatMoney, type CurrencyCode } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Ctx = { currency: CurrencyCode; setCurrency: (c: CurrencyCode) => void };
const CurrencyContext = createContext<Ctx>({ currency: "AED", setCurrency: () => {} });

const KEY = "lcr-currency";

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setState] = useState<CurrencyCode>("AED");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && (CURRENCIES as readonly string[]).includes(saved)) setState(saved as CurrencyCode);
    } catch {}
  }, []);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setState(c);
    try {
      localStorage.setItem(KEY, c);
    } catch {}
  }, []);

  return <CurrencyContext.Provider value={{ currency, setCurrency }}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

/** Price in the visitor's currency. Server HTML always contains AED. */
export function Money({ aed, className }: { aed: number; className?: string }) {
  const { currency } = useCurrency();
  const locale = useLocale() as "en" | "ar";
  return (
    <span className={cn("tabular", className)} suppressHydrationWarning>
      {formatMoney(aed, currency, locale)}
    </span>
  );
}

export function CurrencySwitch({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  const next = currency === "AED" ? "USD" : "AED";
  return (
    <button
      type="button"
      onClick={() => setCurrency(next)}
      className={cn(
        "inline-flex h-10 items-center rounded-full px-3.5 text-[14px] font-semibold tabular text-ink ring-1 ring-line transition-colors hover:bg-surface",
        className,
      )}
      aria-label={`Show prices in ${next}`}
      suppressHydrationWarning
    >
      {currency}
    </button>
  );
}
