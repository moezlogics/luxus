import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCmsPageBySlug } from "@/lib/queries/content";
import type { Locale } from "@/lib/i18n-content";
import { CmsArticle, cmsMetadata } from "@/components/site/CmsArticle";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = await getCmsPageBySlug(slug);
  return page ? cmsMetadata(page, locale, `/${page.slug}`) : {};
}

/** Landing pages created in the admin (Pages), e.g. /car-rental-downtown-dubai. */
export default async function CmsSlugPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const page = await getCmsPageBySlug(slug);
  if (!page) notFound();
  return <CmsArticle page={page} locale={locale} path={`/${page.slug}`} />;
}
