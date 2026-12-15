import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarDays, Check, Cog, Fuel, Users } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCarBySlug, getRelatedCars } from "@/lib/queries/catalog";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { getTestimonials } from "@/lib/queries/content";
import { arabicValue, isNative, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { ORG_ID } from "@/lib/schema";
import { absoluteUrl, canonicalOverride, localePath, mediaUrl } from "@/lib/url";
import { carWhatsappLink, makeCarLinker } from "@/lib/car-links";
import { digitsOnly, telLink } from "@/lib/whatsapp";
import { formatMoney } from "@/lib/pricing";
import { asDate } from "@/lib/dates";
import { CarCard } from "@/components/site/CarCard";
import { ReviewCard } from "@/components/site/ReviewCard";
import { FaqList } from "@/components/site/Faq";
import { JsonLd } from "@/components/site/JsonLd";
import { Money } from "@/components/site/currency";
import { BookingActions, CarGallery, MobileBookingBar, PricePanel, SectionTabs, ShareButton } from "@/components/site/car-client";
import { Breadcrumbs, EnglishOnlyNotice, Rail, RailItem, SectionHeader } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const car = await getCarBySlug(slug);
  if (!car) return {};
  const t = await getTranslations({ locale, namespace: "car" });
  const description =
    tr<string>(car, "seo_description", locale) ||
    plainText(tr<string>(car, "description", locale), 160) ||
    (car.prices.daily
      ? t("metaDescription", { car: car.title, price: formatMoney(car.prices.daily, "AED", locale) })
      : t("metaDescriptionNoPrice", { car: car.title }));
  return buildMetadata({
    locale,
    path: `/cars/${car.slug}`,
    title: tr<string>(car, "seo_title", locale) || t("metaTitle", { car: car.title }),
    description,
    keywords: tr<string>(car, "seo_keywords", locale),
    image: car.images[0]?.url,
    arabicReady: isTranslated("car", car),
    canonicalPath: canonicalOverride(car.canonical, `/cars/${car.slug}`),
  });
}

function nonEmpty(list: unknown): string[] {
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
}

const COLOURS_AR: Record<string, string> = {
  black: "أسود",
  white: "أبيض",
  silver: "فضي",
  grey: "رمادي",
  gray: "رمادي",
  blue: "أزرق",
  red: "أحمر",
  "red wine": "أحمر نبيذي",
  green: "أخضر",
  "neon green": "أخضر نيون",
  orange: "برتقالي",
  purple: "بنفسجي",
  yellow: "أصفر",
  brown: "بني",
  beige: "بيج",
  gold: "ذهبي",
  "dark blue": "أزرق داكن",
  "matte black": "أسود مطفي",
};

function arabicColour(colour: string) {
  return COLOURS_AR[colour.trim().toLowerCase()] ?? colour;
}

export default async function CarPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const car = await getCarBySlug(slug);
  if (!car) notFound();

  const [t, tc, tn, settings, contact, related, testimonials] = await Promise.all([
    getTranslations("car"),
    getTranslations("common"),
    getTranslations("nav"),
    getSiteSettings(),
    getContactInfo(),
    getRelatedCars(car.id, car.categoryId, car.brandId),
    getTestimonials(),
  ]);

  const path = `/cars/${car.slug}`;
  const whatsapp = carWhatsappLink(settings, contact, car, locale);
  const phone = telLink(contact.phone);
  const linker = makeCarLinker(settings, contact, locale);
  const { daily, weekly, monthly, chauffeur } = car.prices;

  const photos = car.images.map((img, i) => ({
    src: mediaUrl(img.url),
    alt: img.altText?.trim() || (i === 0 ? car.title : t("photoAlt", { car: car.title, index: i + 1 })),
  }));

  const description = tr<string>(car, "description", locale);
  const descriptionNative = isNative(car, "description", locale);
  const highlightsAr = locale === "ar" ? nonEmpty(arabicValue(car, "highlights")) : [];
  const highlights = highlightsAr.length ? highlightsAr : nonEmpty(car.highlights);
  const highlightsNative = locale === "en" || highlightsAr.length > 0;
  const requirementsAr = locale === "ar" ? nonEmpty(arabicValue(car, "requirements")) : [];
  const requirements = requirementsAr.length ? requirementsAr : nonEmpty(car.requirments);
  const requirementsNative = locale === "en" || requirementsAr.length > 0;
  const categoryName = tr<string>(car.category, "name", locale);

  const included: string[] = [];
  if (car.mileageLimit) included.push(t("mileage", { km: car.mileageLimit }));
  if (car.additionalMileage) included.push(t("extraKm", { price: formatMoney(car.additionalMileage, "AED", locale) }));
  if (car.insurance) included.push(t("insurance"));
  if (car.oneDayRental) included.push(t("oneDay"));
  if (chauffeur) included.push(t("chauffeurAvailable"));

  const fuel = { PETROL: tc("petrol"), DIESEL: tc("diesel"), HYBRID: tc("hybrid"), ELECTRIC: tc("electric") }[car.fuelType];
  const specs: [string, React.ReactNode][] = [
    [t("make"), <Link key="b" href={`/brands/${car.brand.slug}`} className="underline underline-offset-4 hover:text-brand">{car.brand.name}</Link>],
    [t("model"), car.model],
    [t("year"), car.year],
    [t("bodyType"), <Link key="c" href={`/categories/${car.category.slug}`} className="underline underline-offset-4 hover:text-brand">{categoryName}</Link>],
    [t("transmission"), car.transmission === "MANUAL" ? tc("manual") : tc("automatic")],
    [t("fuel"), fuel],
    [t("seatsLabel"), car.seats],
    [t("doorsLabel"), car.doors],
    [t("bagsLabel"), car.bags],
  ];
  if (car.color) specs.push([t("color"), locale === "ar" ? arabicColour(car.color) : car.color]);
  if (car.engineSize) specs.push([t("engine"), car.engineSize]);
  if (car.horsepower) specs.push([t("power"), t("hp", { value: car.horsepower })]);
  if (car.topSpeed) specs.push([t("topSpeed"), t("kmh", { value: car.topSpeed })]);
  if (car.acceleration) specs.push([t("acceleration"), t("seconds", { value: car.acceleration })]);

  const features = car.carFeatures
    .filter((f) => f.title.trim())
    .map((f) => {
      const native = isNative(f, "title", locale);
      return {
        id: f.id,
        title: native ? tr<string>(f, "title", locale) : f.title,
        tags: nonEmpty(native ? (arabicValue<string[]>(f, "tags") ?? f.tags) : f.tags),
        lang: native ? undefined : "en",
      };
    });

  const faqs = car.carFaqs
    .filter((f) => f.question.trim() && f.answer.trim())
    .map((f) => {
      const native = isNative(f, "question", locale) && isNative(f, "answer", locale);
      return {
        id: f.id,
        question: native ? tr<string>(f, "question", locale) : f.question,
        answer: native ? tr<string>(f, "answer", locale) : f.answer,
        lang: native ? undefined : "en",
      };
    });

  const terms = car.rentalTerms.map((term) => ({
    id: term.id,
    question: (locale === "ar" && term.title_ar.trim()) || term.title,
    answer: (locale === "ar" && term.description_ar.trim()) || term.description,
  }));

  const carReviews = testimonials.filter((r) => r.carId === car.id);

  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["Product", "Car"],
    "@id": `${absoluteUrl(localePath(path, locale))}#car`,
    name: car.title,
    url: absoluteUrl(localePath(path, locale)),
    image: photos.slice(0, 8).map((p) => absoluteUrl(p.src)),
    description: plainText(description, 500) || undefined,
    brand: { "@type": "Brand", name: car.brand.name },
    manufacturer: { "@type": "Organization", name: car.brand.name },
    model: car.model,
    vehicleModelDate: String(car.year),
    bodyType: car.category.name,
    color: car.color || undefined,
    vehicleTransmission: car.transmission === "MANUAL" ? "Manual" : "Automatic",
    fuelType: car.fuelType.charAt(0) + car.fuelType.slice(1).toLowerCase(),
    vehicleSeatingCapacity: car.seats,
    numberOfDoors: car.doors,
    vehicleEngine: car.engineSize || car.horsepower
      ? {
          "@type": "EngineSpecification",
          name: car.engineSize || undefined,
          enginePower: car.horsepower ? { "@type": "QuantitativeValue", value: car.horsepower, unitCode: "BHP" } : undefined,
        }
      : undefined,
  };
  if (daily) {
    productSchema.offers = {
      "@type": "Offer",
      url: absoluteUrl(localePath(path, locale)),
      price: daily,
      priceCurrency: "AED",
      availability: "https://schema.org/InStock",
      businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: daily,
        priceCurrency: "AED",
        unitCode: "DAY",
        referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "DAY" },
      },
      seller: { "@id": ORG_ID },
    };
  }
  if (carReviews.length) {
    productSchema.review = carReviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.authorName },
      datePublished: asDate(r.reviewDate).toISOString().slice(0, 10),
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
      reviewBody: r.body,
    }));
  }

  const bookingProps = {
    car: { id: car.id, title: car.title },
    whatsapp,
    whatsappNumber: contact.whatsapp ? digitsOnly(contact.whatsapp) : null,
    phone,
    daily,
    hasChauffeur: car.hasChauffeur || !!chauffeur,
  };

  const transmission = car.transmission === "MANUAL" ? tc("manual") : tc("automatic");
  const facts = [
    { Icon: CalendarDays, label: t("year"), value: String(car.year) },
    { Icon: Users, label: t("seatsLabel"), value: String(car.seats) },
    { Icon: Cog, label: t("transmission"), value: transmission },
    { Icon: Fuel, label: t("fuel"), value: fuel },
  ];

  const hasAbout = !!plainText(description, 20);
  const tabs = [
    { id: "overview", label: t("overview"), show: included.length > 0 || highlights.length > 0 },
    { id: "prices", label: t("pricing"), show: true, mobileOnly: true },
    { id: "about", label: t("about"), show: hasAbout },
    { id: "specs", label: t("specs"), show: true },
    { id: "requirements", label: t("requirements"), show: requirements.length > 0 },
    { id: "terms", label: t("rentalTerms"), show: terms.length > 0 },
    { id: "faq", label: t("faq"), show: faqs.length > 0 },
    { id: "reviews", label: t("reviews"), show: carReviews.length > 0 },
  ].filter((x) => x.show && !x.mobileOnly);

  const card = "scroll-mt-[calc(var(--header-h)+4rem)] rounded-card bg-white p-5 ring-1 ring-line md:p-7";
  const h2 = "font-wide text-[21px] font-bold text-ink md:text-[24px]";

  const priceCard = (
    <>
      <PricePanel daily={daily} weekly={weekly} monthly={monthly} />
      {chauffeur && (
        <p className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-[14px] text-steel">
          {t("chauffeurPrice")}
          <span>
            <Money aed={chauffeur} className="font-bold text-ink" /> {tc("perDay")}
          </span>
        </p>
      )}
      <div className="mt-5">
        <BookingActions {...bookingProps} />
      </div>
      <p className="mt-4 text-center text-[13px] leading-5 text-steel">
        {t("bookingCardNote")}
        {settings.open247 && <span className="mt-1 block font-semibold text-ink">{t("open247")}</span>}
      </p>
    </>
  );

  return (
    <>
      <JsonLd data={productSchema} />
      <div className="md:container md:pt-5">
        <div className="hidden md:block">
          <Breadcrumbs
            locale={locale}
            items={[
              { name: tn("cars"), path: "/cars" },
              { name: car.brand.name, path: `/brands/${car.brand.slug}` },
              { name: car.title, path },
            ]}
          />
        </div>
        <div className="md:mt-4">
          <CarGallery photos={photos} title={car.title} />
        </div>
      </div>

      <div className="container pb-8">
        <div className="mt-5 grid gap-6 md:mt-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-steel">
                  <Link href={`/brands/${car.brand.slug}`} className="hover:text-ink">
                    {car.brand.name}
                  </Link>
                  {" · "}
                  <Link href={`/categories/${car.category.slug}`} className="hover:text-ink">
                    {categoryName}
                  </Link>
                </p>
                <h1 className="mt-1 font-wide text-[30px] font-bold leading-[1.06] text-ink text-balance md:text-[42px]">{car.title}</h1>
              </div>
              <ShareButton
                title={car.title}
                label
                className="hidden h-10 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-bold text-ink ring-1 ring-line hover:bg-surface md:inline-flex"
              />
            </div>
            {car.extraCategories.length > 0 && (
              <p className="mt-2 text-[14px] text-steel">
                {t("alsoIn")}{" "}
                {car.extraCategories.map((c, i) => (
                  <span key={c.slug}>
                    {i > 0 && ", "}
                    <Link href={`/categories/${c.slug}`} className="font-semibold text-ink underline underline-offset-4 hover:text-brand">
                      {tr<string>(c, "name", locale)}
                    </Link>
                  </span>
                ))}
              </p>
            )}

            <ul className="mt-5 grid grid-cols-4 gap-2 md:gap-3">
              {facts.map(({ Icon, label, value }) => (
                <li key={label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-1 py-3 text-center ring-1 ring-line md:py-4">
                  <Icon className="h-5 w-5 text-ink" strokeWidth={1.8} aria-hidden />
                  <span className="sr-only">{label}: </span>
                  <span className="line-clamp-1 text-[13px] font-bold text-ink md:text-[14px]">{value}</span>
                </li>
              ))}
            </ul>

            <SectionTabs items={tabs} label={t("sections")} className="mt-6" />

            <div className="mt-5 space-y-4">
              {/* Price and booking on phones and tablets (desktop has the side panel) */}
              <section id="prices" className={`${card} lg:hidden`} aria-label={t("pricing")}>
                {priceCard}
              </section>

              {(included.length > 0 || highlights.length > 0) && (
                <section id="overview" className={card} aria-labelledby="h-overview">
                  <h2 id="h-overview" className={h2}>
                    {t("overview")}
                  </h2>
                  {included.length > 0 && (
                    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                      {included.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-[15px] font-medium text-ink">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-highlight">
                            <Check className="h-3.5 w-3.5 text-ink" strokeWidth={3} aria-hidden />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                  {highlights.length > 0 && (
                    <div
                      className={included.length ? "mt-6 border-t border-line pt-6" : "mt-5"}
                      lang={highlightsNative ? undefined : "en"}
                      dir={highlightsNative ? undefined : "ltr"}
                    >
                      <h3 className="text-[16px] font-bold text-ink">{t("highlights")}</h3>
                      <ul className="mt-3 space-y-2.5">
                        {highlights.map((h) => {
                          const [head, ...rest] = h.split(":");
                          return (
                            <li key={h} className="flex gap-3 text-[15px] leading-6 text-ink">
                              <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                              <span>
                                {rest.length ? (
                                  <>
                                    <strong className="font-bold">{head.trim()}:</strong>
                                    <span className="text-steel">{rest.join(":")}</span>
                                  </>
                                ) : (
                                  h
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {hasAbout && (
                <section id="about" className={card} aria-labelledby="h-about">
                  <h2 id="h-about" className={h2}>
                    {t("about")}
                  </h2>
                  {!descriptionNative && <EnglishOnlyNotice className="mt-4" />}
                  <div
                    className="rich mt-4"
                    lang={descriptionNative ? undefined : "en"}
                    dir={descriptionNative ? undefined : "ltr"}
                    dangerouslySetInnerHTML={{ __html: description }}
                  />
                </section>
              )}

              <section id="specs" className={card} aria-labelledby="h-specs">
                <h2 id="h-specs" className={h2}>
                  {t("specs")}
                </h2>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                  {specs.map(([label, value]) => (
                    <div key={label} className="border-b border-dashed border-line py-3">
                      <dt className="text-[13px] font-medium text-steel">{label}</dt>
                      <dd className="mt-0.5 text-[15px] font-bold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
                {features.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-[16px] font-bold text-ink">{t("features")}</h3>
                    <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                      {features.map((f) => (
                        <li key={f.id} className="rounded-2xl bg-surface p-4" lang={f.lang} dir={f.lang ? "ltr" : undefined}>
                          <p className="text-[15px] font-bold text-ink">{f.title}</p>
                          {f.tags.length > 0 && <p className="mt-1 text-[14px] leading-6 text-steel">{f.tags.join(" ")}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>

              {requirements.length > 0 && (
                <section
                  id="requirements"
                  className={card}
                  aria-labelledby="h-requirements"
                  lang={requirementsNative ? undefined : "en"}
                  dir={requirementsNative ? undefined : "ltr"}
                >
                  <h2 id="h-requirements" className={h2}>
                    {t("requirements")}
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {requirements.map((r) => (
                      <li key={r} className="flex items-start gap-3 text-[15px] text-ink">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-highlight">
                          <Check className="h-3.5 w-3.5 text-ink" strokeWidth={3} aria-hidden />
                        </span>
                        {r}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {terms.length > 0 && (
                <section id="terms" className={card} aria-labelledby="h-terms">
                  <h2 id="h-terms" className={h2}>
                    {t("rentalTerms")}
                  </h2>
                  <FaqList items={terms} plain className="mt-2" />
                </section>
              )}

              {faqs.length > 0 && (
                <section id="faq" className={card} aria-labelledby="h-faq">
                  <h2 id="h-faq" className={h2}>
                    {t("faq")}
                  </h2>
                  <FaqList items={faqs} plain className="mt-2" />
                </section>
              )}

              {carReviews.length > 0 && (
                <section id="reviews" className="scroll-mt-[calc(var(--header-h)+4rem)]" aria-labelledby="h-reviews">
                  <h2 id="h-reviews" className={`${h2} mb-4`}>
                    {t("reviews")}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {carReviews.map((r) => (
                      <ReviewCard key={r.id} review={r} locale={locale} />
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="mt-6 md:hidden">
              <Breadcrumbs
                locale={locale}
                schema={false}
                items={[
                  { name: tn("cars"), path: "/cars" },
                  { name: car.brand.name, path: `/brands/${car.brand.slug}` },
                  { name: car.title, path },
                ]}
              />
            </div>
          </div>

          {/* Desktop booking panel */}
          <aside className="hidden lg:col-span-4 lg:block" aria-label={t("pricing")}>
            <div className="sticky top-[calc(var(--header-h)+1.5rem)] rounded-card bg-white p-6 shadow-[0_24px_60px_-34px_rgb(23_25_28/0.35)] ring-1 ring-line">
              {priceCard}
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-12 md:mt-16">
            <SectionHeader title={t("related")} href={`/categories/${car.category.slug}`} linkLabel={tc("viewAll")} />
            <Rail label={t("related")}>
              {related.map((r) => (
                <RailItem key={r.id}>
                  <CarCard car={r} whatsapp={linker(r)} />
                </RailItem>
              ))}
            </Rail>
          </section>
        )}
      </div>
      <MobileBookingBar {...bookingProps} />
    </>
  );
}
