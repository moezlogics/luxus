import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getBlogPost, getRelatedPosts } from "@/lib/queries/content";
import { getSiteSettings } from "@/lib/queries/site";
import { arabicValue, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { ORG_ID } from "@/lib/schema";
import { absoluteUrl, canonicalOverride, localePath, mediaUrl } from "@/lib/url";
import { renderRich } from "@/lib/rich-content";
import { asDate } from "@/lib/dates";
import { BlogCard } from "@/components/site/BlogCard";
import { JsonLd } from "@/components/site/JsonLd";
import { Breadcrumbs, EnglishOnlyNotice } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return {};
  const arabic = locale === "ar" && isTranslated("blog", post);
  const pick = (field: string) => (arabic ? arabicValue<string>(post, field) : undefined);
  return buildMetadata({
    locale,
    path: `/blog/${post.slug}`,
    title: pick("seo_title") || pick("title") || post.seo_title || post.title,
    description: pick("seo_description") || pick("info") || post.seo_description || post.info,
    keywords: post.keywords,
    image: post.cover,
    arabicReady: isTranslated("blog", post),
    canonicalPath: canonicalOverride(post.canonical, `/blog/${post.slug}`),
    type: "article",
    publishedTime: asDate(post.publishedAt ?? post.createdAt).toISOString(),
    modifiedTime: asDate(post.updatedAt).toISOString(),
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const [t, format, settings, related] = await Promise.all([
    getTranslations("blog"),
    getFormatter(),
    getSiteSettings(),
    getRelatedPosts(post.slug, post.tags),
  ]);

  // Arabic is shown only as a whole: a half-translated article reads worse
  // than the English original.
  const arabic = locale === "ar" && isTranslated("blog", post);
  const title = arabic ? tr<string>(post, "title", locale) : post.title;
  const doc = renderRich(arabic ? arabicValue(post, "content") : post.content);
  const minutes = Math.max(1, Math.round(doc.words / 220));
  const published = asDate(post.publishedAt ?? post.createdAt);
  const modified = asDate(post.updatedAt);
  const updated = modified.getTime() - published.getTime() > 86_400_000 ? modified : null;
  const url = absoluteUrl(localePath(`/blog/${post.slug}`, locale));
  const langProps = locale === "ar" && !arabic ? { lang: "en", dir: "ltr" as const } : {};

  return (
    <article className="pb-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "@id": `${url}#article`,
          mainEntityOfPage: url,
          headline: title.slice(0, 110),
          description: plainText(arabic ? tr<string>(post, "info", locale) : post.info, 300) || undefined,
          image: post.cover ? [absoluteUrl(mediaUrl(post.cover))] : undefined,
          datePublished: published.toISOString(),
          dateModified: modified.toISOString(),
          inLanguage: arabic ? "ar" : "en",
          wordCount: doc.words,
          keywords: post.keywords.length ? post.keywords.join(", ") : undefined,
          author: { "@type": "Organization", "@id": ORG_ID, name: settings.SITE_NAME },
          publisher: { "@id": ORG_ID },
        }}
      />

      <div className="container">
        <div className="mx-auto max-w-3xl pt-5 md:pt-8">
          <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/blog" }, { name: title, path: `/blog/${post.slug}` }]} locale={locale} />
          <header className="mt-5" {...langProps}>
            <h1 className="font-wide text-[30px] font-bold leading-[1.08] text-ink text-balance md:text-[46px]">{title}</h1>
            <p className="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold text-steel [&>*]:rounded-full [&>*]:bg-white [&>*]:px-3 [&>*]:py-1.5 [&>*]:ring-1 [&>*]:ring-line">
              <time dateTime={published.toISOString()}>
                {t("published", { date: format.dateTime(published, { year: "numeric", month: "long", day: "numeric" }) })}
              </time>
              {updated && (
                <time dateTime={updated.toISOString()}>
                  {t("updated", { date: format.dateTime(updated, { year: "numeric", month: "long", day: "numeric" }) })}
                </time>
              )}
              <span>{t("readingTime", { minutes })}</span>
            </p>
          </header>
        </div>

        {post.cover && (
          <div className="relative mx-auto mt-7 aspect-[16/9] max-w-5xl overflow-hidden rounded-[28px] bg-mist">
            <Image src={mediaUrl(post.cover)} alt={title} fill priority sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
          </div>
        )}

        <div className="mx-auto mt-6 grid max-w-5xl gap-8 md:mt-8 lg:grid-cols-[1fr_15rem]">
          <div className="min-w-0 max-w-3xl rounded-card bg-white p-5 ring-1 ring-line sm:p-8 md:p-10">
            {locale === "ar" && !arabic && <EnglishOnlyNotice className="mb-6" />}
            {doc.headings.length >= 3 && (
              <nav aria-labelledby="toc" className="mb-8 rounded-2xl bg-surface p-5 lg:hidden" {...langProps}>
                <p id="toc" className="text-[14px] font-bold text-ink">
                  {t("contents")}
                </p>
                <ol className="mt-3 space-y-2 text-[14px]">
                  {doc.headings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-steel hover:text-ink">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="rich rich-article" {...langProps} dangerouslySetInnerHTML={{ __html: doc.html }} />

            {post.tags.length > 0 && (
              <ul className="mt-10 flex flex-wrap gap-2" aria-label="Tags">
                {post.tags.slice(0, 8).map((tag) => (
                  <li key={tag}>
                    <Link
                      href={{ pathname: "/blog", query: { q: tag } }}
                      className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-[13px] font-semibold text-ink ring-1 ring-line hover:ring-ink/25"
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <aside className="mt-12 rounded-[28px] bg-asphalt p-6 text-white md:p-8">
              <p className="font-wide text-[24px] font-bold">{t("ctaTitle")}</p>
              <p className="mt-1.5 text-[15px] text-white/75">{t("ctaText")}</p>
              <Link href="/cars" className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-bold text-ink hover:opacity-90">
                {t("ctaButton")}
              </Link>
            </aside>
          </div>

          {doc.headings.length >= 3 && (
            <nav aria-label={t("contents")} className="hidden lg:block" {...langProps}>
              <div className="sticky top-[calc(var(--header-h)+1.5rem)] rounded-card bg-white p-5 ring-1 ring-line">
                <p className="text-[13px] font-bold text-ink">{t("contents")}</p>
                <ol className="mt-3 space-y-2.5 border-s border-line text-[13px]">
                  {doc.headings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="-ms-px block border-s border-transparent ps-3 text-steel hover:border-ink hover:text-ink">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>
          )}
        </div>

        {related.length > 0 && (
          <section className="mx-auto mt-16 max-w-5xl">
            <h2 className="mb-5 font-wide text-[24px] font-bold text-ink md:text-[30px]">{t("related")}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.id}>
                  <BlogCard post={p} locale={locale} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
