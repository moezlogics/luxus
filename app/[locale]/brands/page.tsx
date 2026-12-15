import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getBrandsWithCounts } from "@/lib/queries/catalog";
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
  const [meta, t] = await Promise.all([getPageMeta("BRANDS"), getTranslations({ locale, namespace: "brands" })]);
  return buildMetadata({
    locale,
    path: "/brands",
    title: (meta && tr<string>(meta, "title", locale)) || t("title"),
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex,
  });
}

export default async function BrandsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tc, brands] = await Promise.all([getTranslations("brands"), getTranslations("common"), getBrandsWithCounts()]);

  return (
    <div className="container pb-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")}>
        <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/brands" }]} locale={locale} />
      </PageHeader>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {brands.map((b) => (
          <li key={b.id}>
            <Link
              href={`/brands/${b.slug}`}
              className="group flex h-full items-center gap-3 rounded-card bg-white p-3 ring-1 ring-line transition hover:shadow-lift hover:ring-ink/20 md:p-4"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center md:h-14 md:w-14">
                {b.logoUrl ? (
                  <Image src={mediaUrl(b.logoUrl)} alt="" width={56} height={56} className="max-h-full w-auto object-contain" />
                ) : (
                  <span className="font-wide text-[18px] font-semibold text-ink">{b.name.slice(0, 2)}</span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-ink">{b.name}</span>
                <span className="block text-[13px] text-steel">{tc("carsCount", { count: b.carCount })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <JsonLd data={itemListSchema(brands.map((b) => absoluteUrl(localePath(`/brands/${b.slug}`, locale))))} />
    </div>
  );
}
