import { getFormatter, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { arabicValue, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { renderRich } from "@/lib/rich-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { canonicalOverride } from "@/lib/url";
import { asDate } from "@/lib/dates";
import { Breadcrumbs, EnglishOnlyNotice } from "./ui";

type CmsPage = {
  slug: string;
  title: string;
  content: unknown;
  excerpt: string | null;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  canonical: string;
  translations: unknown;
  updatedAt: Date;
};

export async function cmsMetadata(page: CmsPage, locale: Locale, path: string): Promise<Metadata> {
  const arabic = locale === "ar" && isTranslated("page", page);
  const pick = (field: string) => (arabic ? arabicValue<string>(page, field) : undefined);
  const html = renderRich(arabic ? arabicValue(page, "content") : page.content).html;
  return buildMetadata({
    locale,
    path,
    title: pick("seo_title") || pick("title") || page.seo_title || page.title,
    description: pick("seo_description") || pick("excerpt") || page.seo_description || page.excerpt || plainText(html),
    keywords: page.seo_keywords,
    arabicReady: isTranslated("page", page),
    canonicalPath: canonicalOverride(page.canonical, path),
  });
}

/** A CMS page (about, legal documents, landing pages) rendered as an article. */
export async function CmsArticle({
  page,
  locale,
  path,
  crumbs = [],
  showUpdated,
  children,
}: {
  page: CmsPage;
  locale: Locale;
  path: string;
  crumbs?: { name: string; path?: string }[];
  showUpdated?: boolean;
  children?: React.ReactNode;
}) {
  const [t, format] = await Promise.all([getTranslations("common"), getFormatter()]);
  const arabic = locale === "ar" && isTranslated("page", page);
  const title = arabic ? tr<string>(page, "title", locale) : page.title;
  const doc = renderRich(arabic ? arabicValue(page, "content") : page.content);
  const langProps = locale === "ar" && !arabic ? { lang: "en", dir: "ltr" as const } : {};

  return (
    <div className="container pb-8">
      <div className="mx-auto max-w-3xl pt-5 md:pt-8">
        <Breadcrumbs items={[...crumbs, { name: title, path }]} locale={locale} />
        <h1 className="mt-5 font-wide text-[30px] font-bold leading-[1.08] text-ink text-balance md:text-[46px]" {...langProps}>
          {title}
        </h1>
        {showUpdated && (
          <p className="mt-3 text-[14px] text-steel">
            {t("lastUpdated", { date: format.dateTime(asDate(page.updatedAt), { year: "numeric", month: "long", day: "numeric" }) })}
          </p>
        )}
        {locale === "ar" && !arabic && <EnglishOnlyNotice className="mt-6" />}
        <div className="mt-6 rounded-card bg-white p-5 ring-1 ring-line sm:p-8 md:mt-8 md:p-10">
          <div className="rich" {...langProps} dangerouslySetInnerHTML={{ __html: doc.html }} />
          {children}
        </div>
      </div>
    </div>
  );
}
