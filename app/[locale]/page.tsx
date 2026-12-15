import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomePageSectionType } from "@prisma/client";
import { ArrowRight, ArrowUpRight, Headset, MessageCircle } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getBrandsWithCounts, getCategoriesWithCounts, getHomeCars } from "@/lib/queries/catalog";
import { getFaqs, getHomeHero, getHomeSections, getLatestPosts, getTestimonials } from "@/lib/queries/content";
import { getContactInfo, getPageMeta, getSiteSettings } from "@/lib/queries/site";
import { isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata } from "@/lib/seo";
import { businessSchema, websiteSchema } from "@/lib/schema";
import { mediaUrl } from "@/lib/url";
import { formatMoney } from "@/lib/pricing";
import { waLink } from "@/lib/whatsapp";
import { makeCarLinker } from "@/lib/car-links";
import { CarCard } from "@/components/site/CarCard";
import { ReviewCard } from "@/components/site/ReviewCard";
import { BlogCard } from "@/components/site/BlogCard";
import { FaqList } from "@/components/site/Faq";
import { JsonLd } from "@/components/site/JsonLd";
import { Money } from "@/components/site/currency";
import { Rail, RailItem, SectionHeader } from "@/components/site/ui";
import { HeroSearch } from "@/components/site/hero-search";
import { WhatsAppIcon } from "@/components/site/icons";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const [meta, hero] = await Promise.all([getPageMeta("HOME"), getHomeHero()]);
  const heading = locale === "ar" ? hero?.heading_ar || hero?.heading : hero?.heading;
  return buildMetadata({
    locale,
    path: "/",
    title: (meta && tr<string>(meta, "title", locale)) || heading || "Luxus Car Rental",
    description: (meta && tr<string>(meta, "description", locale)) || (locale === "ar" ? hero?.description_ar : hero?.description),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex,
  });
}

/** Title and subtitle an editor set for a home section, per locale. */
function sectionText(
  section: { config: unknown; config_ar: unknown } | undefined,
  locale: Locale,
  fallback: { title: string; subtitle?: string },
) {
  const pick = (cfg: unknown) => (cfg && typeof cfg === "object" ? (cfg as Record<string, unknown>) : {});
  const own = pick(locale === "ar" ? section?.config_ar : section?.config);
  const title = typeof own.title === "string" && own.title.trim() ? own.title : fallback.title;
  const subtitle = typeof own.subtitle === "string" && own.subtitle.trim() ? own.subtitle : fallback.subtitle;
  return { title, subtitle };
}

export default async function HomePage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tc, tn, settings, contact, hero, sections, homeCars, categories, brands, testimonials, faqs, posts] =
    await Promise.all([
      getTranslations("home"),
      getTranslations("common"),
      getTranslations("nav"),
      getSiteSettings(),
      getContactInfo(),
      getHomeHero(),
      getHomeSections(),
      getHomeCars(),
      getCategoriesWithCounts(),
      getBrandsWithCounts(),
      getTestimonials(),
      getFaqs(),
      getLatestPosts(6),
    ]);

  const linker = makeCarLinker(settings, contact, locale);
  const whatsapp = waLink(contact.whatsapp);
  const totalCars = brands.reduce((sum, b) => sum + b.carCount, 0);
  const heroImage = hero?.imageUrl && !/\.gif($|\?)/i.test(hero.imageUrl) ? mediaUrl(hero.imageUrl) : null;
  const heading = (locale === "ar" ? hero?.heading_ar : null) || hero?.heading || t("fallbackHeading");
  const description = (locale === "ar" ? hero?.description_ar : null) || hero?.description;
  const tagline = (locale === "ar" ? hero?.tagline_ar : null) || hero?.tagline;

  const byType = new Map(sections.map((s) => [s.type, s]));
  const has = (type: HomePageSectionType) => byType.has(type);
  const order = sections.map((s) => s.type).filter((type) => type !== HomePageSectionType.HERO);

  const blocks: Partial<Record<HomePageSectionType, React.ReactNode>> = {};
  const section = "container py-8 md:py-12";

  if (homeCars.recommended.length) {
    const text = sectionText(byType.get(HomePageSectionType.RECOMMENDED_CARS), locale, {
      title: t("recommendedTitle"),
      subtitle: t("recommendedSubtitle"),
    });
    blocks.RECOMMENDED_CARS = (
      <section className={section} aria-labelledby="h-recommended">
        <SectionHeader id="h-recommended" title={text.title} subtitle={text.subtitle} href="/cars" linkLabel={tc("viewAll")} />
        <Rail label={text.title}>
          {homeCars.recommended.map((car) => (
            <RailItem key={car.id}>
              <CarCard car={car} whatsapp={linker(car)} />
            </RailItem>
          ))}
        </Rail>
      </section>
    );
  }

  if (homeCars.affordable.length) {
    const text = sectionText(byType.get(HomePageSectionType.AFFORDABLE_CARS), locale, {
      title: t("affordableTitle"),
      subtitle: t("affordableSubtitle"),
    });
    blocks.AFFORDABLE_CARS = (
      <section className={section} aria-labelledby="h-affordable">
        <SectionHeader id="h-affordable" title={text.title} subtitle={text.subtitle} href="/cars?sort=price-asc" linkLabel={tc("viewAll")} />
        <Rail label={text.title}>
          {homeCars.affordable.map((car) => (
            <RailItem key={car.id}>
              <CarCard car={car} whatsapp={linker(car)} />
            </RailItem>
          ))}
        </Rail>
      </section>
    );
  }

  if (categories.length) {
    const text = sectionText(byType.get(HomePageSectionType.CATEGORIES), locale, {
      title: t("typesTitle"),
      subtitle: t("typesSubtitle"),
    });
    blocks.CATEGORIES = (
      <section className={section} aria-labelledby="h-types">
        <SectionHeader id="h-types" title={text.title} subtitle={text.subtitle} href="/categories" linkLabel={tc("viewAll")} />
        <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-5 sm:px-5 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] lg:gap-4 lg:overflow-visible lg:px-0">
          {categories.map((cat) => (
            <li key={cat.id} className="w-[104px] shrink-0 snap-start sm:w-[120px] lg:w-auto">
              <Link href={`/categories/${cat.slug}`} className="group flex flex-col items-center text-center">
                <span className="relative block aspect-square w-full">
                  <span className="absolute inset-0 overflow-hidden rounded-full bg-mist ring-4 ring-white transition-shadow group-hover:shadow-lift">
                    {cat.cover && (
                      <Image
                        src={mediaUrl(cat.cover)}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 180px, 120px"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                      />
                    )}
                  </span>
                  <span className="absolute -bottom-1 start-1/2 min-w-8 -translate-x-1/2 rounded-full bg-asphalt px-2 py-0.5 text-[12px] font-bold text-white ring-2 ring-white tabular rtl:translate-x-1/2">
                    {cat.carCount}
                  </span>
                </span>
                <span className="mt-3 line-clamp-2 text-[14px] font-bold leading-tight text-ink">{tr<string>(cat, "name", locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (brands.length) {
    // The 12 brands with the most cars; the full list lives on /brands.
    const topBrands = [...brands].sort((a, b) => b.carCount - a.carCount || a.name.localeCompare(b.name)).slice(0, 12);
    const text = sectionText(byType.get(HomePageSectionType.BRANDS), locale, {
      title: t("brandsTitle"),
      subtitle: t("brandsSubtitle"),
    });
    blocks.BRANDS = (
      <section className={section} aria-labelledby="h-brands">
        <SectionHeader id="h-brands" title={text.title} subtitle={text.subtitle} href="/brands" linkLabel={tc("viewAll")} />
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {topBrands.map((b) => (
            <li key={b.id}>
              <Link
                href={`/brands/${b.slug}`}
                className="group flex h-full flex-col items-center rounded-card bg-white px-2 pb-3 pt-4 text-center ring-1 ring-line transition hover:shadow-lift hover:ring-ink/20"
              >
                <span className="flex h-14 w-full items-center justify-center">
                  {b.logoUrl ? (
                    <Image src={mediaUrl(b.logoUrl)} alt="" width={96} height={96} className="h-full max-h-12 w-auto object-contain" />
                  ) : (
                    <span className="font-wide text-[20px] font-bold text-ink">{b.name.slice(0, 2)}</span>
                  )}
                </span>
                <span className="mt-2.5 line-clamp-1 text-[13px] font-bold text-ink sm:text-[14px]">{b.name}</span>
                <span className="text-[12px] font-medium text-steel">{tc("carsCount", { count: b.carCount })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (testimonials.length) {
    const text = sectionText(byType.get(HomePageSectionType.TESTIMONIALS), locale, {
      title: t("reviewsTitle"),
      subtitle: t("reviewsSubtitle"),
    });
    blocks.TESTIMONIALS = (
      <section className={section} aria-labelledby="h-reviews">
        <SectionHeader id="h-reviews" title={text.title} subtitle={text.subtitle} />
        <Rail label={text.title}>
          {testimonials.map((r) => (
            <RailItem key={r.id} className="w-[86%] sm:w-[60%] md:w-[42%] lg:w-[calc(33.333%-11px)]">
              <ReviewCard review={r} locale={locale} />
            </RailItem>
          ))}
        </Rail>
      </section>
    );
  }

  if (faqs.length) {
    const text = sectionText(byType.get(HomePageSectionType.FAQ), locale, { title: t("faqTitle") });
    const items = faqs.map((f) => {
      const ar = locale === "ar" && f.question_ar.trim() && f.answer_ar.trim();
      return {
        id: f.id,
        question: ar ? f.question_ar : f.question,
        answer: ar ? f.answer_ar : f.answer,
        lang: locale === "ar" && !ar ? "en" : undefined,
      };
    });
    blocks.FAQ = (
      <section className={section} aria-labelledby="h-faq">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-4">
            <SectionHeader id="h-faq" title={text.title} subtitle={text.subtitle} className="mb-0" />
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener"
                className="mt-6 hidden items-center gap-3 rounded-card bg-white p-4 ring-1 ring-line transition hover:shadow-lift lg:flex"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-whatsapp text-white">
                  <MessageCircle className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold text-ink">{tn("chat")}</span>
                  <span className="block text-[13px] text-steel">{tagline || t("howStep2Title")}</span>
                </span>
              </a>
            )}
          </div>
          <FaqList items={items} className="min-w-0 lg:col-span-8" />
        </div>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((i) => ({
              "@type": "Question",
              name: i.question,
              acceptedAnswer: { "@type": "Answer", text: i.answer },
            })),
          }}
        />
      </section>
    );
  }

  if (posts.length) {
    const text = sectionText(byType.get(HomePageSectionType.BLOGS), locale, {
      title: t("blogTitle"),
      subtitle: t("blogSubtitle"),
    });
    blocks.BLOGS = (
      <section className={section} aria-labelledby="h-blog">
        <SectionHeader id="h-blog" title={text.title} subtitle={text.subtitle} href="/blog" linkLabel={tc("viewAll")} />
        <Rail label={text.title}>
          {posts.map((p) => (
            <RailItem key={p.id} className="w-[82%] sm:w-[48%] md:w-[38%] lg:w-[calc(33.333%-11px)]">
              <BlogCard post={p} locale={locale} />
            </RailItem>
          ))}
        </Rail>
      </section>
    );
  }

  const budget = homeCars.budgets.length > 0 && (
    <section className={section} key="budget" aria-labelledby="h-budget">
      <div className="relative overflow-hidden rounded-[28px] bg-asphalt px-5 py-7 text-white md:px-10 md:py-11">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full border-[28px] border-white/[0.04]"
        />
        <h2 id="h-budget" className="relative font-wide text-[26px] font-bold leading-tight md:text-[36px]">
          {t("budgetTitle")}
        </h2>
        <p className="relative mt-2 max-w-xl text-[15px] leading-6 text-white/65 md:text-[16px]">{t("budgetSubtitle")}</p>
        <ul className="relative mt-6 grid grid-cols-2 gap-2.5 md:mt-8 md:grid-cols-4 md:gap-3">
          {homeCars.budgets.map((b) => (
            <li key={b.max}>
              <Link
                href={`/cars?maxPrice=${b.max}&sort=price-desc`}
                className="group flex h-full flex-col rounded-[20px] bg-white/[0.06] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.12] md:p-5"
              >
                <span className="text-[13px] font-medium text-white/60">{t("budgetCount", { count: b.count })}</span>
                <span className="mt-1 font-wide text-[19px] font-bold leading-tight md:text-[22px]">
                  {t("budgetBand", { price: formatMoney(b.max, "AED", locale) })}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-bold text-highlight">
                  {t("seeCars")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );

  const howSteps = [
    { title: t("howStep1Title"), text: t("howStep1Text") },
    { title: t("howStep2Title"), text: t("howStep2Text") },
    { title: t("howStep3Title"), text: t("howStep3Text") },
  ];

  const how = (
    <section className={section} key="how" aria-labelledby="h-how">
      <SectionHeader id="h-how" label={t("howLabel")} title={t("howTitle")} />
      <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
        {howSteps.map((s, i) => (
          <li key={i} className="rounded-card bg-white p-5 ring-1 ring-line md:p-6">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-brand font-wide text-[15px] font-bold text-white tabular">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-4 text-[18px] font-bold text-ink">{s.title}</h3>
            <p className="mt-1.5 text-[15px] leading-6 text-steel">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );

  const chauffeur = homeCars.chauffeurCount > 0 && (
    <section className={section} key="chauffeur">
      <div className="flex flex-col gap-6 rounded-[28px] bg-highlight px-6 py-8 md:flex-row md:items-center md:justify-between md:gap-10 md:px-10 md:py-10">
        <div className="max-w-xl">
          <h2 className="font-wide text-[26px] font-bold leading-tight text-ink md:text-[34px]">{t("chauffeurTitle")}</h2>
          <p className="mt-2 text-[15px] leading-6 text-ink/70 md:text-[16px]">{t("chauffeurText", { count: homeCars.chauffeurCount })}</p>
        </div>
        <Link
          href="/car-with-driver"
          className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-asphalt pe-1.5 ps-5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 md:self-auto"
        >
          {t("chauffeurCta")}
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink">
            <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </span>
        </Link>
      </div>
    </section>
  );

  // Editors control order and visibility; the budget band and "how it works"
  // sit after the first car row, the chauffeur band before the FAQ.
  const firstCarRow = order.find((x) => x === "RECOMMENDED_CARS" || x === "AFFORDABLE_CARS");
  const body: React.ReactNode[] = [];
  let howPlaced = false;
  let chauffeurPlaced = false;
  for (const type of order) {
    if (type === "FAQ" && !chauffeurPlaced) {
      body.push(chauffeur);
      chauffeurPlaced = true;
    }
    const block = blocks[type];
    if (block) body.push(<div key={type}>{block}</div>);
    if (type === firstCarRow && !howPlaced) {
      body.push(budget, how);
      howPlaced = true;
    }
  }
  if (!howPlaced) body.push(budget, how);
  if (!chauffeurPlaced) body.push(chauffeur);

  const showHero = has(HomePageSectionType.HERO) || sections.length === 0;

  // Hero photos: the editor's hero image first, then the top recommended cars.
  const heroCars = [...homeCars.recommended, ...homeCars.affordable].filter((c) => c.image).slice(0, 3);
  const collage = [
    ...(heroImage ? [{ src: heroImage, alt: heading, car: null as (typeof heroCars)[number] | null }] : []),
    ...heroCars.map((c) => ({ src: mediaUrl(c.image), alt: c.imageAlt || c.title, car: c })),
  ].slice(0, 3);
  const chip = heroCars[0];

  const typeOptions = categories.map((c) => ({ value: c.slug, label: tr<string>(c, "name", locale) }));
  const budgetOptions = homeCars.budgets.map((b) => ({ value: String(b.max), label: t("budgetUpTo", { price: formatMoney(b.max, "AED", locale) }) }));

  const stats = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-steel">
                {totalCars > 0 && (
                  <span className="flex items-center gap-3">
                    <span className="flex -space-x-3 rtl:space-x-reverse">
                      {heroCars.map((c) => (
                        <span key={c.id} className="relative h-10 w-10 overflow-hidden rounded-full bg-mist ring-2 ring-surface">
                          <Image src={mediaUrl(c.image)} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                      ))}
                    </span>
                    <span className="leading-tight">
                      <strong className="block font-wide text-[17px] font-bold text-ink tabular">{totalCars}</strong>
                      {t("statCars")}
                    </span>
                  </span>
                )}
                {brands.length > 0 && (
                  <span className="leading-tight">
                    <strong className="block font-wide text-[17px] font-bold text-ink tabular">{brands.length}</strong>
                    {t("statBrands")}
                  </span>
                )}
                {homeCars.fromDaily && (
                  <span className="leading-tight">
                    <strong className="block font-wide text-[17px] font-bold text-ink">
                      <Money aed={homeCars.fromDaily} />
                    </strong>
                    {t("statPerDay")}
                  </span>
                )}
              </div>
  );

  return (
    <>
      <JsonLd data={businessSchema(settings, contact, locale)} />
      <JsonLd data={websiteSchema(settings, locale)} />

      {showHero && (
        <section className="container pb-6 pt-6 md:pb-10 md:pt-12">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-6">
              <h1 className="font-wide text-[36px] font-bold leading-[1.02] text-ink text-balance sm:text-[46px] lg:text-[60px]">
                {heading}
              </h1>
              {description && <p className="mt-4 max-w-lg text-[17px] leading-7 text-steel md:text-[18px] md:leading-8">{description}</p>}

              <div className="mt-6 hidden lg:block">{stats}</div>
            </div>

            {collage.length > 0 && (
              <div className="relative hidden min-w-0 lg:col-span-6 lg:block">
                <div className="grid h-[440px] grid-cols-5 grid-rows-2 gap-3">
                  {collage.map((p, i) => (
                    <div
                      key={p.src}
                      className={
                        i === 0
                          ? "relative col-span-3 row-span-2 overflow-hidden rounded-[26px] bg-mist"
                          : "relative col-span-2 overflow-hidden rounded-[22px] bg-mist"
                      }
                    >
                      <Image
                        src={p.src}
                        alt={p.alt}
                        fill
                        priority={i === 0}
                        fetchPriority={i === 0 ? "high" : undefined}
                        sizes={i === 0 ? "(min-width: 1280px) 400px, 32vw" : "(min-width: 1280px) 260px, 20vw"}
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
                {chip && (
                  <Link
                    href={`/cars/${chip.slug}`}
                    className="absolute -bottom-5 start-6 flex max-w-[78%] items-center gap-3 rounded-2xl bg-white py-2.5 pe-4 ps-2.5 shadow-lift ring-1 ring-line transition hover:ring-ink/20"
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-mist">
                      <Image src={mediaUrl(chip.image)} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-bold text-ink">{chip.title}</span>
                      {chip.prices.daily && (
                        <span className="block text-[13px] text-steel">
                          <Money aed={chip.prices.daily} className="font-bold text-ink" /> {tc("perDay")}
                        </span>
                      )}
                    </span>
                  </Link>
                )}
              </div>
            )}
          </div>

          <HeroSearch
            types={typeOptions}
            budgets={budgetOptions}
            labels={{
              searchCar: t("searchCar"),
              searchPlaceholder: t("searchPlaceholder"),
              searchType: t("searchType"),
              anyType: t("anyType"),
              searchBudget: t("searchBudget"),
              anyBudget: t("anyBudget"),
              searchCars: t("searchCars"),
            }}
            className="mt-7 lg:mt-12"
          />
          <div className="mt-5 lg:hidden">{stats}</div>

          {tagline && (
            <p className="mt-4 flex items-center gap-2 text-[14px] font-medium text-steel">
              <Headset className="h-4 w-4 text-brand" aria-hidden />
              {tagline}
            </p>
          )}
        </section>
      )}

      {body}
    </>
  );
}
