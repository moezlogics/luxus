import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getBrandBySlug, getBrandsWithCounts, listCars } from "@/lib/queries/catalog";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { isNative, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { absoluteUrl, canonicalOverride, localePath, mediaUrl } from "@/lib/url";
import { makeCarLinker } from "@/lib/car-links";
import { CarGrid } from "@/components/site/CarGrid";
import { JsonLd } from "@/components/site/JsonLd";
import { Breadcrumbs, EnglishOnlyNotice, PageHeader } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return {};
  const [t, cars] = await Promise.all([getTranslations({ locale, namespace: "brands" }), listCars({ brand: slug, perPage: 1 })]);
  return buildMetadata({
    locale,
    path: `/brands/${brand.slug}`,
    title: tr<string>(brand, "seo_title", locale) || t("brandTitle", { brand: brand.name }),
    description:
      tr<string>(brand, "seo_description", locale) ||
      plainText(tr<string>(brand, "description", locale)) ||
      t("brandIntro", { brand: brand.name, count: cars.total }),
    keywords: tr<string>(brand, "seo_keywords", locale),
    image: cars.cars[0]?.image || brand.logoUrl,
    arabicReady: isTranslated("brand", brand),
    canonicalPath: canonicalOverride(brand.canonical, `/brands/${brand.slug}`),
    // A brand without cars is a thin page: keep it out of the index.
    noindex: cars.total === 0,
  });
}

export default async function BrandPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const [t, tn, result, brands, settings, contact] = await Promise.all([
    getTranslations("brands"),
    getTranslations("nav"),
    listCars({ brand: slug, perPage: 60 }),
    getBrandsWithCounts(),
    getSiteSettings(),
    getContactInfo(),
  ]);
  const linker = makeCarLinker(settings, contact, locale);
  const description = tr<string>(brand, "description", locale);
  const native = isNative(brand, "description", locale);
  const others = brands.filter((b) => b.slug !== brand.slug);

  return (
    <div className="container pb-8">
      <PageHeader title={t("brandTitle", { brand: brand.name })} subtitle={t("brandIntro", { brand: brand.name, count: result.total })}>
        <Breadcrumbs items={[{ name: tn("brands"), path: "/brands" }, { name: brand.name, path: `/brands/${brand.slug}` }]} locale={locale} />
        {brand.logoUrl && (
          <Image src={mediaUrl(brand.logoUrl)} alt={brand.name} width={64} height={64} className="mt-5 h-12 w-auto object-contain md:h-14" />
        )}
      </PageHeader>

      {result.cars.length ? (
        <CarGrid cars={result.cars} linker={linker} />
      ) : (
        <div className="rounded-card bg-white px-6 py-12 text-center ring-1 ring-line">
          <p className="font-wide text-[20px] font-bold text-ink">{t("empty", { brand: brand.name })}</p>
          <Link href="/cars" className="mt-5 inline-flex h-12 items-center rounded-full bg-asphalt px-6 text-[15px] font-bold text-white">
            {t("browseAll")}
          </Link>
        </div>
      )}

      {plainText(description, 40) && (
        <section className="mt-10 max-w-4xl rounded-card bg-white p-5 ring-1 ring-line sm:p-8 md:mt-14">
          {!native && <EnglishOnlyNotice className="mb-5" />}
          <div className="rich" lang={native ? undefined : "en"} dir={native ? undefined : "ltr"} dangerouslySetInnerHTML={{ __html: description }} />
        </section>
      )}

      {others.length > 0 && (
        <nav className="mt-10 md:mt-14" aria-labelledby="other-brands">
          <h2 id="other-brands" className="font-wide text-[22px] font-bold text-ink">
            {t("otherBrands")}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {others.map((b) => (
              <li key={b.id}>
                <Link href={`/brands/${b.slug}`} className="inline-flex h-10 items-center rounded-full bg-white px-4 text-[14px] font-semibold text-ink ring-1 ring-line hover:ring-ink/25">
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {result.cars.length > 0 && (
        <JsonLd data={itemListSchema(result.cars.map((c) => absoluteUrl(localePath(`/cars/${c.slug}`, locale))))} />
      )}
    </div>
  );
}
