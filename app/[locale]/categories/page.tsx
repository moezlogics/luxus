import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getCategoriesWithCounts } from "@/lib/queries/catalog";
import { getPageMeta } from "@/lib/queries/site";
import { isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { absoluteUrl, localePath, mediaUrl } from "@/lib/url";
import { JsonLd } from "@/components/site/JsonLd";
import { Breadcrumbs, PageHeader } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [meta, t] = await Promise.all([getPageMeta("CATEGORIES"), getTranslations({ locale, namespace: "categories" })]);
  return buildMetadata({
    locale,
    path: "/categories",
    title: (meta && tr<string>(meta, "title", locale)) || t("title"),
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex,
  });
}

export default async function CategoriesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tc, categories] = await Promise.all([
    getTranslations("categories"),
    getTranslations("common"),
    getCategoriesWithCounts(),
  ]);

  return (
    <div className="container pb-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")}>
        <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/categories" }]} locale={locale} />
      </PageHeader>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {categories.map((c, i) => (
          <li key={c.id}>
            <Link href={`/categories/${c.slug}`} className="group block h-full rounded-card bg-white p-2 ring-1 ring-line transition hover:shadow-lift hover:ring-ink/20">
              <div className="relative aspect-[4/3] overflow-hidden rounded-photo bg-mist">
                {c.cover && (
                  <Image
                    src={mediaUrl(c.cover)}
                    alt=""
                    fill
                    priority={i < 2}
                    sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <p className="mt-2.5 px-1.5 text-[16px] font-bold text-ink">{tr<string>(c, "name", locale)}</p>
              <p className="px-1.5 pb-1.5 text-[13px] font-medium text-steel">{tc("carsCount", { count: c.carCount })}</p>
            </Link>
          </li>
        ))}
      </ul>

      <JsonLd data={itemListSchema(categories.map((c) => absoluteUrl(localePath(`/categories/${c.slug}`, locale))))} />
    </div>
  );
}
