import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Search } from "lucide-react";
import { Link } from "@/i18n/routing";
import { listBlogPosts } from "@/lib/queries/content";
import { getPageMeta } from "@/lib/queries/site";
import { isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata } from "@/lib/seo";
import { localePath } from "@/lib/url";
import { one, pageParam, type SearchParams } from "@/lib/car-filters";
import { BlogCard } from "@/components/site/BlogCard";
import { Breadcrumbs, PageHeader, Pagination } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<SearchParams> };

const PER_PAGE = 12;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const [meta, t] = await Promise.all([getPageMeta("BLOGS"), getTranslations({ locale, namespace: "blog" })]);
  const page = pageParam(sp);
  const q = one(sp.q);
  const title = (meta && tr<string>(meta, "title", locale)) || t("title");
  const base = await buildMetadata({
    locale,
    path: !q && page > 1 ? `/blog?page=${page}` : "/blog",
    title,
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex || !!q,
  });
  return page > 1 && !q ? { ...base, title: { absolute: `${title} (${page})` } } : base;
}

export default async function BlogIndex({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 60);
  const page = pageParam(sp);
  const [t, result] = await Promise.all([getTranslations("blog"), listBlogPosts(page, PER_PAGE, q || undefined)]);

  const hrefFor = (p: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return `/blog${s ? `?${s}` : ""}`;
  };

  const [first, ...rest] = result.posts;
  const featureFirst = page === 1 && !q && !!first;

  return (
    <div className="container pb-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")}>
        <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/blog" }]} locale={locale} />
      </PageHeader>

      <form action={localePath("/blog", locale)} method="get" role="search" className="relative mb-8 max-w-md">
        <label htmlFor="blog-q" className="sr-only">
          {t("searchPlaceholder")}
        </label>
        <Search className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden />
        <input
          id="blog-q"
          name="q"
          type="search"
          defaultValue={q}
          enterKeyHint="search"
          placeholder={t("searchPlaceholder")}
          className="h-12 w-full rounded-full bg-white pe-4 ps-11 text-[16px] font-semibold text-ink ring-1 ring-line placeholder:font-medium placeholder:text-steel/70 focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
      </form>

      {result.posts.length === 0 ? (
        <div className="rounded-card bg-white px-6 py-12 text-center ring-1 ring-line">
          <p className="text-[16px] font-semibold text-ink">{t("noResults", { q })}</p>
          <Link href="/blog" className="mt-4 inline-block text-[15px] font-semibold text-brand underline underline-offset-4">
            {t("allGuides")}
          </Link>
        </div>
      ) : (
        <>
          {featureFirst && (
            <div className="mb-12">
              <BlogCard post={first} locale={locale} priority variant="feature" />
            </div>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {(featureFirst ? rest : result.posts).map((p, i) => (
              <li key={p.id}>
                <BlogCard post={p} locale={locale} priority={!featureFirst && i < 2} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Pagination page={page} pages={result.pages} hrefFor={hrefFor} />
    </div>
  );
}
