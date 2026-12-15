import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getCategoriesWithCounts, getCategoryBySlug, listCars } from "@/lib/queries/catalog";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { isNative, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { absoluteUrl, canonicalOverride, localePath } from "@/lib/url";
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
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  const [t, cars] = await Promise.all([getTranslations({ locale, namespace: "categories" }), listCars({ type: slug, perPage: 1 })]);
  const name = tr<string>(category, "name", locale);
  return buildMetadata({
    locale,
    path: `/categories/${category.slug}`,
    title: tr<string>(category, "seo_title", locale) || t("categoryTitle", { name }),
    description:
      tr<string>(category, "seo_description", locale) ||
      plainText(tr<string>(category, "description", locale)) ||
      t("categoryIntro", { name, count: cars.total }),
    keywords: tr<string>(category, "seo_keywords", locale),
    image: cars.cars[0]?.image,
    arabicReady: isTranslated("category", category),
    canonicalPath: canonicalOverride(category.canonical, `/categories/${category.slug}`),
    noindex: cars.total === 0,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [t, tn, result, categories, settings, contact] = await Promise.all([
    getTranslations("categories"),
    getTranslations("nav"),
    listCars({ type: slug, perPage: 60 }),
    getCategoriesWithCounts(),
    getSiteSettings(),
    getContactInfo(),
  ]);
  const linker = makeCarLinker(settings, contact, locale);
  const name = tr<string>(category, "name", locale);
  const description = tr<string>(category, "description", locale);
  const native = isNative(category, "description", locale);
  const others = categories.filter((c) => c.slug !== category.slug);

  return (
    <div className="container pb-8">
      <PageHeader title={t("categoryTitle", { name })} subtitle={t("categoryIntro", { name, count: result.total })}>
        <Breadcrumbs items={[{ name: tn("types"), path: "/categories" }, { name, path: `/categories/${category.slug}` }]} locale={locale} />
      </PageHeader>

      {result.cars.length ? (
        <CarGrid cars={result.cars} linker={linker} />
      ) : (
        <div className="rounded-card bg-white px-6 py-12 text-center ring-1 ring-line">
          <p className="font-wide text-[20px] font-bold text-ink">{t("empty")}</p>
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
        <nav className="mt-10 md:mt-14" aria-labelledby="other-types">
          <h2 id="other-types" className="font-wide text-[22px] font-bold text-ink">
            {t("otherTypes")}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {others.map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="inline-flex h-10 items-center rounded-full bg-white px-4 text-[14px] font-semibold text-ink ring-1 ring-line hover:ring-ink/25">
                  {tr<string>(c, "name", locale)}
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
