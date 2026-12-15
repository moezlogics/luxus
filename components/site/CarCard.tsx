import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarDays, Cog, Users } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { CarCardData } from "@/lib/queries/catalog";
import { tr, type Locale } from "@/lib/i18n-content";
import { mediaUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { Money } from "./currency";
import { WhatsAppIcon } from "./icons";

type Props = {
  car: CarCardData;
  whatsapp?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Show the with-driver daily price instead of self-drive prices. */
  chauffeur?: boolean;
};

export async function CarCard({ car, whatsapp, sizes, priority, className, chauffeur }: Props) {
  const [t, tn, locale] = await Promise.all([getTranslations("common"), getTranslations("nav"), getLocale()]);
  const daily = chauffeur ? car.prices.chauffeur : car.prices.daily;
  const weekly = chauffeur ? null : car.prices.weekly;
  const type = tr<string>(car.category, "name", locale as Locale);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-card bg-white p-2 ring-1 ring-line transition duration-300 hover:-translate-y-0.5 hover:shadow-lift hover:ring-ink/20",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-photo bg-mist">
        {car.image ? (
          <Image
            src={mediaUrl(car.image)}
            alt={car.imageAlt || car.title}
            fill
            sizes={sizes || "(min-width: 1280px) 300px, (min-width: 1024px) 31vw, (min-width: 640px) 47vw, 86vw"}
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-steel">{car.brand.name}</div>
        )}
        <div className="absolute start-2.5 top-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold text-ink shadow-sm">{type}</span>
          {car.hasChauffeur && !chauffeur && (
            <span className="rounded-full bg-asphalt/90 px-2.5 py-1 text-[12px] font-semibold text-white">{tn("withDriver")}</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3">
        <h3 className="line-clamp-1 text-[16.5px] font-bold leading-snug text-ink">
          <Link href={`/cars/${car.slug}`} className="after:absolute after:inset-0 after:rounded-card after:content-['']">
            {car.title}
          </Link>
        </h3>
        <p className="mb-3 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-steel">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            <span className="tabular">{car.year}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            <span className="sr-only">{t("seats", { count: car.seats })}</span>
            <span aria-hidden className="tabular">{car.seats}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Cog className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            {car.transmission === "MANUAL" ? t("manual") : t("automatic")}
          </span>
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-line pt-3">
          {daily ? (
            <div className="min-w-0">
              <p className="leading-none">
                <Money aed={daily} className="font-wide text-[19px] font-bold text-ink" />
                <span className="ms-1 text-[13px] font-medium text-steel">{chauffeur ? t("perDayWithDriver") : t("perDay")}</span>
              </p>
              {weekly && (
                <p className="mt-1.5 text-[12.5px] text-steel">
                  <Money aed={weekly} /> {t("perWeek")}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[14px] font-semibold text-steel">{t("priceOnRequest")}</p>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener"
              aria-label={`${t("whatsappUs")}: ${car.title}`}
              className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-whatsapp/10 text-whatsapp transition-colors hover:bg-whatsapp hover:text-white"
            >
              <WhatsAppIcon className="h-[19px] w-[19px]" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
