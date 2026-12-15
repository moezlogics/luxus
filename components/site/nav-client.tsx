"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Car, Globe, Home, Phone, Tag, UserRound, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { switchLocale } from "@/lib/locale-cookie";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";
import { CurrencySwitch } from "./currency";

type Href = Parameters<typeof Link>[0]["href"];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop nav: one pill group, the current section filled dark. */
export function DesktopNav({ links, label }: { links: { href: string; label: string }[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="hidden items-center gap-0.5 rounded-full bg-surface p-1 ring-1 ring-line lg:flex">
      {links.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href as Href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-4 text-[14px] font-semibold transition-colors",
              active ? "bg-asphalt text-white" : "text-ink/70 hover:bg-white hover:text-ink",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Switches the whole site to the other language on the same URL: the choice
 * is saved in a cookie and the page reloads in that language.
 */
export function LanguageToggle({ className, compact }: { className?: string; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const other = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      onClick={() => switchLocale(other)}
      lang={other}
      aria-label={`${t("languageLabel")}: ${other === "ar" ? t("switchToArabic") : t("switchToEnglish")}`}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-surface",
        className,
      )}
    >
      <Globe className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
      <span className={cn(other === "ar" && "font-arabic", compact && "max-sm:hidden")}>
        {other === "ar" ? t("switchToArabic") : t("switchToEnglish")}
      </span>
    </button>
  );
}

type MenuLink = { href: string; label: string };

export function MobileMenu({
  links,
  secondary,
  whatsapp,
  phone,
  arabicEnabled,
}: {
  links: MenuLink[];
  secondary: MenuLink[];
  whatsapp: string | null;
  phone: string | null;
  arabicEnabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("nav");

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-asphalt text-white transition-opacity hover:opacity-90 lg:hidden"
        aria-label={t("menu")}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
          <path d="M5 9h14M5 15h9" className="rtl:-scale-x-100 rtl:origin-center" />
        </svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={t("menu")}>
          <button className="absolute inset-0 animate-fade-in bg-ink/45" aria-label={t("close")} onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[90dvh] animate-sheet-up overflow-y-auto rounded-t-sheet bg-white pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pb-2 pt-3">
              <span className="mx-auto mb-1 h-1 w-10 rounded-full bg-line" aria-hidden />
            </div>
            <div className="flex items-center justify-between px-5 pb-2">
              <span className="font-wide text-[22px] font-bold text-ink">{t("menu")}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="-me-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink"
                aria-label={t("close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="px-3">
              {links.map((l) => {
                const active = isActive(pathname, l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href as Href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-14 items-center justify-between rounded-2xl px-3 text-[18px] font-semibold",
                      active ? "bg-highlight text-ink" : "text-ink hover:bg-surface",
                    )}
                  >
                    {l.label}
                    <ArrowUpRight className="h-5 w-5 text-steel rtl:-scale-x-100" aria-hidden />
                  </Link>
                );
              })}
            </nav>
            <nav className="mx-5 mt-3 flex flex-wrap gap-2 border-t border-line pt-4">
              {secondary.map((l) => (
                <Link
                  key={l.href}
                  href={l.href as Href}
                  className="inline-flex h-10 items-center rounded-full bg-surface px-4 text-[14px] font-medium text-ink"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="mx-5 mt-4 flex flex-wrap items-center gap-2">
              {arabicEnabled && <LanguageToggle />}
              <CurrencySwitch />
            </div>
            {(whatsapp || phone) && (
              <div className="mx-5 mt-5 grid grid-cols-2 gap-2">
                {whatsapp && (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-whatsapp text-[15px] font-semibold text-white"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    {t("chat")}
                  </a>
                )}
                {phone && (
                  <a
                    href={phone}
                    className={cn(
                      "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-asphalt text-[15px] font-semibold text-white",
                      !whatsapp && "col-span-2",
                    )}
                  >
                    <Phone className="h-[18px] w-[18px]" aria-hidden />
                    {t("call")}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * App-style tab bar on phones, floating above the page. Hidden on car pages,
 * which have their own booking bar in the same place.
 */
export function BottomNav({ whatsapp }: { whatsapp: string | null }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  if (/^\/cars\/[^/]+$/.test(pathname)) return null;

  const items = [
    { href: "/", label: t("home"), Icon: Home },
    { href: "/cars", label: t("cars"), Icon: Car },
    { href: "/brands", label: t("brands"), Icon: Tag },
    { href: "/car-with-driver", label: t("withDriver"), Icon: UserRound },
  ];

  return (
    <nav
      aria-label={t("menu")}
      className="fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-stretch rounded-[26px] bg-asphalt/95 px-1.5 shadow-float ring-1 ring-white/10 backdrop-blur-xl md:hidden"
    >
      {items.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href as Href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 transition-colors",
              active ? "text-white" : "text-white/60",
            )}
          >
            <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-highlight text-ink")}>
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.9} aria-hidden />
            </span>
            <span className={cn("max-w-full truncate text-[11px] leading-none", active ? "font-semibold" : "font-medium")}>{label}</span>
          </Link>
        );
      })}
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-white/90"
        >
          <span className="grid h-8 w-12 place-items-center rounded-full bg-whatsapp text-white">
            <WhatsAppIcon className="h-[18px] w-[18px]" />
          </span>
          <span className="max-w-full truncate text-[11px] font-medium leading-none">{t("chat")}</span>
        </a>
      ) : (
        <Link
          href="/company/contact"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-white/60"
        >
          <span className="grid h-8 w-12 place-items-center rounded-full">
            <Phone className="h-[19px] w-[19px]" strokeWidth={1.9} aria-hidden />
          </span>
          <span className="max-w-full truncate text-[11px] font-medium leading-none">{t("contact")}</span>
        </Link>
      )}
    </nav>
  );
}
