"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";

type Source = "contact" | "car" | "chauffeur";

const inputCls =
  "h-12 w-full rounded-2xl border border-transparent bg-surface px-4 text-[16px] font-medium text-ink placeholder:text-steel/70 focus:border-ink/20 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/25 aria-[invalid=true]:border-red-500";

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

/**
 * Booking request saved to the admin Leads inbox. After sending, the visitor
 * can continue the same conversation on WhatsApp with their details filled in.
 */
export function LeadForm({
  source,
  car,
  whatsappNumber,
  defaultDriver = false,
  showDriverOption = true,
  className,
}: {
  source: Source;
  car?: { id: string; title: string } | null;
  whatsappNumber?: string | null;
  defaultDriver?: boolean;
  showDriverOption?: boolean;
  className?: string;
}) {
  const t = useTranslations("lead");
  const locale = useLocale();
  const uid = useId();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const v = (k: string) => String(data.get(k) ?? "").trim();
    const next: Record<string, string> = {};
    if (v("name").length < 2) next.name = t("invalidName");
    const phoneDigits = v("phone").replace(/\D/g, "");
    if (phoneDigits.length < 7 || !/^[+0-9 ()-]+$/.test(v("phone"))) next.phone = t("invalidPhone");
    if (v("pickupDate") && v("returnDate") && v("returnDate") < v("pickupDate")) next.returnDate = t("invalidDates");
    setErrors(next);
    if (Object.keys(next).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }

    setState("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: v("name"),
          phone: v("phone"),
          email: v("email"),
          message: v("message"),
          pickupDate: v("pickupDate"),
          returnDate: v("returnDate"),
          withDriver: showDriverOption ? data.get("withDriver") === "on" : defaultDriver,
          carId: car?.id ?? "",
          source,
          pageUrl: window.location.pathname,
          locale,
          company: v("company"),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const lines = [
        car ? car.title : null,
        v("pickupDate") && `${t("pickup")}: ${v("pickupDate")}`,
        v("returnDate") && `${t("return")}: ${v("returnDate")}`,
        (showDriverOption ? data.get("withDriver") === "on" : defaultDriver) ? t("withDriver") : null,
        v("message") || null,
        `${v("name")}, ${v("phone")}`,
      ].filter(Boolean);
      setSummary(lines.join("\n"));
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    const wa = whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(summary)}` : null;
    return (
      <div className={cn("py-4 text-center", className)} role="status">
        <CheckCircle2 className="mx-auto h-10 w-10 text-whatsapp" aria-hidden />
        <p className="mt-3 text-[18px] font-semibold text-ink">{t("successTitle")}</p>
        <p className="mx-auto mt-1.5 max-w-sm text-[15px] leading-6 text-steel">{t("successText")}</p>
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener"
            className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-whatsapp px-5 text-[15px] font-semibold text-white"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t("continueWhatsapp")}
          </a>
        )}
      </div>
    );
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`${uid}-${k}-err`} className="mt-1.5 text-[13px] text-red-600">
        {errors[k]}
      </p>
    ) : null;
  const a11y = (k: string) => ({
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${uid}-${k}-err` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className={cn("space-y-4", className)}>
      {car && <p className="text-[14px] text-steel">{t("carLine", { car: car.title })}</p>}
      <div>
        <label htmlFor={`${uid}-name`} className="mb-1.5 block text-[14px] font-medium text-ink">
          {t("name")}
        </label>
        <input id={`${uid}-name`} name="name" autoComplete="name" required maxLength={80} className={inputCls} {...a11y("name")} />
        {err("name")}
      </div>
      <div>
        <label htmlFor={`${uid}-phone`} className="mb-1.5 block text-[14px] font-medium text-ink">
          {t("phone")}
        </label>
        <input
          id={`${uid}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          maxLength={24}
          placeholder="+971"
          dir="ltr"
          className={cn(inputCls, "text-start rtl:text-end")}
          {...a11y("phone")}
        />
        {err("phone")}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-pickup`} className="mb-1.5 block text-[14px] font-medium text-ink">
            {t("pickup")}
          </label>
          <input id={`${uid}-pickup`} name="pickupDate" type="date" min={today()} className={inputCls} />
        </div>
        <div>
          <label htmlFor={`${uid}-return`} className="mb-1.5 block text-[14px] font-medium text-ink">
            {t("return")}
          </label>
          <input id={`${uid}-return`} name="returnDate" type="date" min={today()} className={inputCls} {...a11y("returnDate")} />
        </div>
      </div>
      {err("returnDate")}
      {showDriverOption && (
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-surface px-4 py-3.5 text-[15px] font-semibold text-ink">
          {t("withDriver")}
          <input type="checkbox" name="withDriver" defaultChecked={defaultDriver} className="h-5 w-5 accent-[hsl(var(--brand))]" />
        </label>
      )}
      <div>
        <label htmlFor={`${uid}-email`} className="mb-1.5 block text-[14px] font-medium text-ink">
          {t("email")}
        </label>
        <input id={`${uid}-email`} name="email" type="email" autoComplete="email" maxLength={120} dir="ltr" className={cn(inputCls, "text-start rtl:text-end")} />
      </div>
      <div>
        <label htmlFor={`${uid}-message`} className="mb-1.5 block text-[14px] font-medium text-ink">
          {t("message")}
        </label>
        <textarea
          id={`${uid}-message`}
          name="message"
          rows={3}
          maxLength={2000}
          placeholder={t("messagePlaceholder")}
          className={cn(inputCls, "h-auto py-3")}
        />
      </div>
      {/* Honeypot */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[14px] text-red-700">
          {t("error")}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "sending"}
        className="h-[52px] w-full rounded-full bg-asphalt text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
      >
        {state === "sending" ? t("sending") : t("submit")}
      </button>
      <p className="text-center text-[12px] text-steel">{t("privacy")}</p>
    </form>
  );
}
