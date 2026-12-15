"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Images, Phone, Share2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Money } from "./currency";
import { WhatsAppIcon } from "./icons";
import { LeadForm } from "./LeadForm";
import { Sheet } from "./sheet";

type Photo = { src: string; alt: string };

/* ------------------------------------------------------------------ */
/* Gallery                                                              */
/* ------------------------------------------------------------------ */

/** Native share sheet on phones; copies the link elsewhere. */
export function ShareButton({ title, className, label }: { title: string; className?: string; label?: boolean }) {
  const t = useTranslations("car");
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <button type="button" onClick={share} className={className} aria-label={t("share")}>
      {copied ? <Check className="h-[18px] w-[18px]" aria-hidden /> : <Share2 className="h-[18px] w-[18px]" aria-hidden />}
      {label && <span>{copied ? t("copied") : t("share")}</span>}
    </button>
  );
}

export function CarGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const t = useTranslations("car");
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  const onScroll = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    setIndex(Math.min(Math.max(i, 0), photos.length - 1));
  }, [photos.length]);

  const scrollToPhoto = (i: number) => {
    const el = strip.current;
    if (!el) return;
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: dir * i * el.clientWidth, behavior: "smooth" });
  };

  if (!photos.length) return <div className="aspect-[4/3] rounded-sheet bg-mist" />;

  const extra = photos.length - 5;
  const roundBtn = "grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-md backdrop-blur";

  return (
    <>
      {/* Phones: swipeable strip with back and share on top, thumbnails below */}
      <div className="md:hidden">
        <div className="relative">
          <div
            ref={strip}
            onScroll={onScroll}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
            aria-roledescription="carousel"
            aria-label={title}
          >
            {photos.map((p, i) => (
              <button
                key={p.src + i}
                type="button"
                onClick={() => setLightbox(i)}
                className="relative aspect-[4/3] w-full shrink-0 snap-center bg-mist"
                aria-label={t("openGallery", { index: i + 1 })}
              >
                <Image src={p.src} alt={p.alt} fill priority={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="100vw" className="object-cover" />
              </button>
            ))}
          </div>
          <Link href="/cars" className={cn(roundBtn, "absolute start-3 top-3")} aria-label={t("back")}>
            <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </Link>
          <ShareButton title={title} className={cn(roundBtn, "absolute end-3 top-3")} />
          {photos.length > 1 && (
            <span className="pointer-events-none absolute bottom-3 end-3 rounded-full bg-ink/75 px-2.5 py-1 text-[12px] font-bold text-white tabular" aria-live="polite">
              {index + 1} / {photos.length}
            </span>
          )}
        </div>
        {photos.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-3 sm:px-5">
            {photos.map((p, i) => (
              <button
                key={p.src + i}
                type="button"
                onClick={() => scrollToPhoto(i)}
                className={cn(
                  "relative h-14 w-[76px] shrink-0 overflow-hidden rounded-xl bg-mist transition",
                  i === index ? "ring-2 ring-asphalt ring-offset-2 ring-offset-surface" : "opacity-75",
                )}
                aria-label={t("openGallery", { index: i + 1 })}
                aria-current={i === index ? "true" : undefined}
              >
                <Image src={p.src} alt="" fill sizes="76px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tablet and desktop: mosaic */}
      <div
        className={cn(
          "relative hidden gap-2 overflow-hidden rounded-[24px] md:grid",
          photos.length >= 5 ? "aspect-[16/7] grid-cols-4 grid-rows-2" : photos.length > 1 ? "aspect-[16/7] grid-cols-2" : "aspect-[16/8]",
        )}
      >
        {photos.slice(0, photos.length >= 5 ? 5 : 2).map((p, i) => (
          <button
            key={p.src + i}
            type="button"
            onClick={() => setLightbox(i)}
            className={cn("group relative overflow-hidden bg-mist", photos.length >= 5 && i === 0 && "col-span-2 row-span-2")}
            aria-label={t("openGallery", { index: i + 1 })}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              priority={i === 0}
              fetchPriority={i === 0 ? "high" : undefined}
              sizes={i === 0 ? "(min-width: 1280px) 640px, 50vw" : "(min-width: 1280px) 320px, 25vw"}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </button>
        ))}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => setLightbox(0)}
            className="absolute bottom-4 end-4 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-bold text-ink shadow-md transition hover:bg-surface"
          >
            <Images className="h-4 w-4" aria-hidden />
            {extra > 0 ? t("allPhotosButton", { count: photos.length }) : t("allPhotos", { count: photos.length })}
          </button>
        )}
      </div>

      {lightbox !== null && <Lightbox photos={photos} start={lightbox} onClose={() => setLightbox(null)} />}
    </>
  );
}

/**
 * Sticky jump links to the sections of a car page; the section in view is
 * marked as the user scrolls.
 */
export function SectionTabs({ items, label, className }: { items: { id: string; label: string }[]; label: string; className?: string }) {
  const [active, setActive] = useState(items[0]?.id);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  // Keep the active tab visible in the horizontally scrolling row, without
  // ever scrolling the page itself.
  useEffect(() => {
    const bar = nav.current;
    const el = bar?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!bar || !el) return;
    const b = bar.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.left < b.left) bar.scrollBy({ left: r.left - b.left - 16, behavior: "smooth" });
    else if (r.right > b.right) bar.scrollBy({ left: r.right - b.right + 16, behavior: "smooth" });
  }, [active]);

  return (
    <nav
      ref={nav}
      aria-label={label}
      className={cn(
        "no-scrollbar sticky top-header z-30 -mx-4 overflow-x-auto border-b border-line bg-surface/95 px-4 backdrop-blur sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0",
        className,
      )}
    >
      <ul className="flex gap-6">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              data-id={i.id}
              aria-current={active === i.id ? "true" : undefined}
              className={cn(
                "relative flex h-12 items-center whitespace-nowrap text-[15px] font-semibold transition-colors",
                active === i.id
                  ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand"
                  : "text-steel hover:text-ink",
              )}
            >
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Lightbox({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const t = useTranslations("car");
  const tc = useTranslations("common");
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: dir * i * el.clientWidth, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (el) {
      const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      el.scrollLeft = dir * start * el.clientWidth;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [start]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      const rtl = document.dir === "rtl";
      if (e.key === "ArrowRight") goTo(Math.min(index + (rtl ? -1 : 1), photos.length - 1));
      if (e.key === "ArrowLeft") goTo(Math.max(index + (rtl ? 1 : -1), 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index, onClose, photos.length]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-black" role="dialog" aria-modal="true" aria-label={t("photo", { index: index + 1, total: photos.length })}>
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-[14px] tabular" aria-live="polite">
          {t("photo", { index: index + 1, total: photos.length })}
        </span>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="-me-2 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
          aria-label={t("closeGallery")}
        >
          <X className="h-6 w-6" />
        </button>
      </div>
      <div className="relative flex-1">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
          }}
          className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto"
        >
          {photos.map((p, i) => (
            <div key={p.src + i} className="relative h-full w-full shrink-0 snap-center">
              <Image src={p.src} alt={p.alt} fill sizes="100vw" className="object-contain" loading={Math.abs(i - start) < 2 ? "eager" : "lazy"} />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => goTo(Math.max(index - 1, 0))}
          disabled={index === 0}
          className="absolute start-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 md:inline-flex"
          aria-label={tc("prevSlide")}
        >
          <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
        </button>
        <button
          type="button"
          onClick={() => goTo(Math.min(index + 1, photos.length - 1))}
          disabled={index === photos.length - 1}
          className="absolute end-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 md:inline-flex"
          aria-label={tc("nextSlide")}
        >
          <ChevronRight className="h-6 w-6 rtl:rotate-180" />
        </button>
      </div>
      <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* Price                                                                */
/* ------------------------------------------------------------------ */

type PriceOption = { key: "day" | "week" | "month"; amount: number; days: number };

export function PricePanel({ daily, weekly, monthly }: { daily: number | null; weekly: number | null; monthly: number | null }) {
  const t = useTranslations("common");
  const tCar = useTranslations("car");
  const options: PriceOption[] = [
    daily ? { key: "day" as const, amount: daily, days: 1 } : null,
    weekly ? { key: "week" as const, amount: weekly, days: 7 } : null,
    monthly ? { key: "month" as const, amount: monthly, days: 30 } : null,
  ].filter((o): o is PriceOption => o !== null);
  const [active, setActive] = useState(0);

  if (!options.length) return <p className="text-[17px] font-semibold text-ink">{t("priceOnRequest")}</p>;
  const current = options[Math.min(active, options.length - 1)];
  const unit = { day: t("perDay"), week: t("perWeek"), month: t("perMonth") }[current.key];
  const label = { day: t("day"), week: t("week"), month: t("month") };

  return (
    <div>
      {options.length > 1 && (
        <div role="tablist" aria-label={tCar("pricing")} className="mb-5 grid rounded-full bg-surface p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
          {options.map((o, i) => (
            <button
              key={o.key}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={cn(
                "h-10 rounded-full text-[14px] font-bold transition-colors",
                i === active ? "bg-asphalt text-white" : "text-steel hover:text-ink",
              )}
            >
              {label[o.key]}
            </button>
          ))}
        </div>
      )}
      <p className="leading-none" role="tabpanel">
        <Money aed={current.amount} className="font-wide text-[34px] font-bold text-ink" />
        <span className="ms-1.5 text-[15px] text-steel">{unit}</span>
      </p>
      {current.days > 1 && (
        <p className="mt-2 text-[14px] text-steel">
          {tCar.rich("perDayEquivalent", { price: () => <Money aed={Math.round(current.amount / current.days)} /> })}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Booking                                                              */
/* ------------------------------------------------------------------ */

type BookingProps = {
  car: { id: string; title: string };
  whatsapp: string | null;
  whatsappNumber: string | null;
  phone: string | null;
  daily: number | null;
  hasChauffeur: boolean;
};

function useLeadSheet() {
  const [open, setOpen] = useState(false);
  return { open, show: () => setOpen(true), hide: useCallback(() => setOpen(false), []) };
}

/** Buttons in the desktop side panel and under the price on phones. */
export function BookingActions({ car, whatsapp, whatsappNumber, phone, hasChauffeur }: BookingProps) {
  const t = useTranslations("car");
  const tl = useTranslations("lead");
  const sheet = useLeadSheet();
  return (
    <div className="space-y-2.5">
      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener"
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-whatsapp text-[16px] font-bold text-white transition-opacity hover:opacity-90"
        >
          <WhatsAppIcon className="h-5 w-5" />
          {t("bookWhatsapp")}
        </a>
      )}
      <button
        type="button"
        onClick={sheet.show}
        className="h-[52px] w-full rounded-full bg-asphalt text-[15px] font-bold text-white transition-opacity hover:opacity-90"
      >
        {t("sendRequest")}
      </button>
      {phone && (
        <a
          href={phone}
          className="flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-ink ring-1 ring-line transition-colors hover:bg-surface"
        >
          <Phone className="h-[18px] w-[18px]" aria-hidden />
          {t("call")}
        </a>
      )}
      <Sheet open={sheet.open} onClose={sheet.hide} title={tl("title")}>
        <LeadForm source="car" car={car} whatsappNumber={whatsappNumber} showDriverOption={hasChauffeur} />
      </Sheet>
    </div>
  );
}

/** Floating price-and-book bar at the bottom of the screen on phones. */
export function MobileBookingBar({ whatsapp, phone, daily }: BookingProps) {
  const t = useTranslations("car");
  const tc = useTranslations("common");
  return (
    <div className="fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-center gap-2 rounded-[26px] bg-asphalt/95 pe-2 ps-5 shadow-float ring-1 ring-white/10 backdrop-blur-xl md:hidden">
      <div className="min-w-0 flex-1 text-white">
        {daily ? (
          <p className="truncate leading-tight">
            <Money aed={daily} className="font-wide text-[19px] font-bold" />
            <span className="ms-1 text-[13px] text-white/60">{tc("perDay")}</span>
          </p>
        ) : (
          <p className="text-[14px] font-semibold text-white/80">{tc("priceOnRequest")}</p>
        )}
      </div>
      {phone && (
        <a href={phone} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-white" aria-label={t("call")}>
          <Phone className="h-5 w-5" />
        </a>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-whatsapp px-5 text-[15px] font-bold text-white">
          <WhatsAppIcon className="h-5 w-5" />
          {t("bookShort")}
        </a>
      )}
    </div>
  );
}
