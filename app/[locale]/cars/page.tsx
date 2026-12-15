import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getBrandsWithCounts, getCategoriesWithCounts, listCars } from "@/lib/queries/catalog";
import { getContactInfo, getPageMeta, getSiteSettings } from "@/lib/queries/site";
import { isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { absoluteUrl, localePath } from "@/lib/url";
import { makeCarLinker } from "@/lib/car-links";
import { carsQuery, pageParam, parseCarSearch, type SearchParams } from "@/lib/car-filters";
import { CarCard } from "@/components/site/CarCard";
import { CarFilters } from "@/components/site/CarFilters";
import { JsonLd } from "@/components/site/JsonLd";
import { Breadcrumbs, PageHeader, Pagination } from "@/components/site/ui";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const [meta, t] = await Promise.all([getPageMeta("CARS"), getTranslations({ locale, namespace: "cars" })]);
  const page = pageParam(sp);
  const refined = Object.keys(sp).some((k) => k !== "page");
  const base = await buildMetadata({
    locale,
    // Filtered and sorted views consolidate to the main list; page 2+ stay
    // self-canonical so every car stays reachable for crawlers.
    path: !refined && page > 1 ? `/cars?page=${page}` : "/cars",
    title: (meta && tr<string>(meta, "title", locale)) || t("title"),
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex || !!sp.q,
  });
  if (page > 1 && !refined) {
    const title = `${(meta && tr<string>(meta, "title", locale)) || t("title")} (${page})`;
    return { ...base, title: { absolute: title } };
  }
  return base;
}

export default async function CarsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;

  const [t, brands, categories, settings, contact] = await Promise.all([
    getTranslations("cars"),
    getBrandsWithCounts(),
    getCategoriesWithCounts(),
    getSiteSettings(),
    getContactInfo(),
  ]);

  const { filters, values, refined } = parseCarSearch(sp, {
    brands: brands.map((b) => b.slug),
    types: categories.map((c) => c.slug),
  });
  const result = await listCars(filters);
  const linker = makeCarLinker(settings, contact, locale);

  const hrefForPage = (p: number) => {
    const q = new URLSearchParams(carsQuery(values));
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/cars${s ? `?${s}` : ""}`;
  };

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-[14px] font-semibold transition-colors",
      active ? "bg-asphalt text-white" : "bg-white text-ink ring-1 ring-line hover:ring-ink/25",
    );

  const typeNav = (
    <nav aria-label={t("type")} className="no-scrollbar -mx-4 mt-3 overflow-x-auto px-4 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0">
      <ul className="flex gap-2 pb-1">
        <li>
          <Link href={{ pathname: "/cars", query: carsQuery(values, { type: "" }) }} className={chip(!values.type)} scroll={false}>
            {t("allTypes")}
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={{ pathname: "/cars", query: carsQuery(values, { type: c.slug }) }}
              className={chip(values.type === c.slug)}
              aria-current={values.type === c.slug ? "true" : undefined}
              scroll={false}
            >
              {tr<string>(c, "name", locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <div className="container pb-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")} className="pb-5 md:pb-7">
        <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/cars" }]} locale={locale} />
      </PageHeader>

      <CarFilters
        key={JSON.stringify(values)}
        brands={brands.map((b) => ({ slug: b.slug, name: b.name, count: b.carCount }))}
        initial={values}
        typeNav={typeNav}
        refined={refined}
        resultLabel={
          <>
            {values.q && <span className="font-bold text-ink">{t("searchFor", { q: values.q })}</span>}
            <span className="font-bold text-ink">{t("resultCount", { count: result.total })}</span>
          </>
        }
      />

      {result.cars.length ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
          {result.cars.map((car, i) => (
            <li key={car.id}>
              <CarCard car={car} whatsapp={linker(car)} priority={i < 2} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-card bg-white px-6 py-12 text-center ring-1 ring-line">
          <p className="font-wide text-[20px] font-bold text-ink">{t("noResults")}</p>
          <p className="mt-1.5 text-[15px] text-steel">{t("noResultsHint")}</p>
          <Link href="/cars" className="mt-5 inline-flex h-12 items-center rounded-full bg-asphalt px-6 text-[15px] font-bold text-white">
            {t("clearFilters")}
          </Link>
        </div>
      )}

      <Pagination page={result.page} pages={result.pages} hrefFor={hrefForPage} />

      {result.cars.length > 0 && (
        <JsonLd data={itemListSchema(result.cars.map((c) => absoluteUrl(localePath(`/cars/${c.slug}`, locale))))} />
      )}
    </div>
  );
}
