import { getTranslations } from "next-intl/server";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { JsonLd } from "./JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import type { Locale } from "@/lib/i18n-content";

type Href = Parameters<typeof Link>[0]["href"];

export function SectionHeader({
  title,
  subtitle,
  label,
  href,
  linkLabel,
  as: Tag = "h2",
  className,
  id,
}: {
  title: string;
  subtitle?: string | null;
  /** Short fact above the title, e.g. "56 cars". */
  label?: string | null;
  href?: string;
  linkLabel?: string;
  as?: "h1" | "h2";
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4 md:mb-7", className)}>
      <div className="min-w-0">
        {label && (
          <p className="mb-1.5 flex items-center gap-2 text-[13px] font-bold text-brand">
            <span className="h-2 w-2 rounded-full bg-brand" aria-hidden />
            {label}
          </p>
        )}
        <Tag id={id} className="font-wide text-[24px] font-bold leading-[1.12] text-ink text-balance md:text-[32px]">
          {title}
        </Tag>
        {subtitle && <p className="mt-2 max-w-xl text-[15px] leading-6 text-steel md:text-[16px]">{subtitle}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href as Href}
          aria-label={`${linkLabel}: ${title}`}
          className="group inline-flex shrink-0 items-center gap-2 text-[14px] font-bold text-ink"
        >
          <span className="hidden sm:inline">{linkLabel}</span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line transition-colors group-hover:bg-asphalt group-hover:text-white group-hover:ring-asphalt">
            <ArrowRight className="h-[18px] w-[18px] rtl:rotate-180" aria-hidden />
          </span>
        </Link>
      )}
    </div>
  );
}

/** Horizontal scroll-snap row; on phones items peek past the edge. */
export function Rail({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div
      role="list"
      aria-label={label}
      className={cn(
        "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-1 sm:-mx-5 sm:scroll-px-5 sm:px-5 lg:mx-0 lg:px-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function RailItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="listitem" className={cn("w-[80%] shrink-0 snap-start sm:w-[46%] md:w-[31%] lg:w-[calc(25%-12px)]", className)}>
      {children}
    </div>
  );
}

export async function Breadcrumbs({
  items,
  locale,
  schema = true,
}: {
  items: { name: string; path?: string }[];
  locale: Locale;
  /** Off for a second copy of the same trail on the page. */
  schema?: boolean;
}) {
  const t = await getTranslations("common");
  const all = [{ name: t("breadcrumbHome"), path: "/" }, ...items];
  const withPaths = all.filter((i): i is { name: string; path: string } => !!i.path);
  return (
    <>
      <nav aria-label="Breadcrumb" className="no-scrollbar overflow-x-auto">
        <ol className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-steel">
          {all.map((item, i) => (
            <li key={i} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden />}
              {item.path && i < all.length - 1 ? (
                <Link href={item.path as Href} className="hover:text-ink">
                  {item.name}
                </Link>
              ) : (
                <span aria-current={i === all.length - 1 ? "page" : undefined} className="text-ink/80">
                  {item.name}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {schema && <JsonLd data={breadcrumbSchema(withPaths, locale)} />}
    </>
  );
}

export async function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const t = await getTranslations("common");
  const btn =
    "inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-bold text-ink ring-1 ring-line transition-colors hover:bg-asphalt hover:text-white hover:ring-asphalt";
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={hrefFor(page - 1) as Href} rel="prev" className={btn}>
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {t("previous")}
        </Link>
      ) : (
        <span />
      )}
      <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-steel ring-1 ring-line">{t("page", { page, pages })}</span>
      {page < pages ? (
        <Link href={hrefFor(page + 1) as Href} rel="next" className={btn}>
          {t("next")}
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export async function EnglishOnlyNotice({ className }: { className?: string }) {
  const t = await getTranslations("common");
  return (
    <p className={cn("rounded-2xl bg-highlight/50 px-4 py-3 text-[14px] text-ink/80", className)} lang="ar">
      {t("englishOnly")}
    </p>
  );
}

export function PageHeader({
  title,
  subtitle,
  label,
  children,
  className,
}: {
  title: string;
  subtitle?: string | null;
  label?: string | null;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("pb-6 pt-5 md:pb-9 md:pt-8", className)}>
      {children}
      {label && (
        <p className="mt-5 flex items-center gap-2 text-[13px] font-bold text-brand">
          <span className="h-2 w-2 rounded-full bg-brand" aria-hidden />
          {label}
        </p>
      )}
      <h1
        className={cn(
          "font-wide text-[30px] font-bold leading-[1.06] text-ink text-balance md:text-[46px]",
          label ? "mt-1.5" : "mt-4",
        )}
      >
        {title}
      </h1>
      {subtitle && <p className="mt-3 max-w-2xl text-[16px] leading-7 text-steel md:text-[18px] md:leading-8">{subtitle}</p>}
    </div>
  );
}
