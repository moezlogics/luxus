import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategoryBySlug, listCars } from "@/lib/queries/catalog";
import { getContactInfo, getPageMeta, getSiteSettings } from "@/lib/queries/site";
import { isNative, isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata, plainText } from "@/lib/seo";
import { itemListSchema } from "@/lib/schema";
import { absoluteUrl, localePath } from "@/lib/url";
import { makeCarLinker } from "@/lib/car-links";
import { digitsOnly, waLink } from "@/lib/whatsapp";
import { CarGrid } from "@/components/site/CarGrid";
import { JsonLd } from "@/components/site/JsonLd";
import { LeadForm } from "@/components/site/LeadForm";
import { WhatsAppIcon } from "@/components/site/icons";
import { Breadcrumbs, EnglishOnlyNotice, PageHeader } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale }> };

/** Long-form chauffeur copy is kept on the (otherwise unused) category of the same name. */
const CONTENT_CATEGORY = "car-with-driver";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [meta, t] = await Promise.all([getPageMeta("RENT_WITH_DRIVER"), getTranslations({ locale, namespace: "chauffeur" })]);
  return buildMetadata({
    locale,
    path: "/car-with-driver",
    title: (meta && tr<string>(meta, "title", locale)) || t("title"),
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex,
  });
}

export default async function ChauffeurPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, result, content, settings, contact] = await Promise.all([
    getTranslations("chauffeur"),
    listCars({ driver: true, perPage: 60 }),
    getCategoryBySlug(CONTENT_CATEGORY),
    getSiteSettings(),
    getContactInfo(),
  ]);
  const linker = makeCarLinker(settings, contact, locale);
  const description = content ? tr<string>(content, "description", locale) : "";
  const native = content ? isNative(content, "description", locale) : true;
  const whatsapp = waLink(contact.whatsapp || contact.phone, t("whatsappText"));

  return (
    <div className="container pb-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")}>
        <Breadcrumbs items={[{ name: t("breadcrumb"), path: "/car-with-driver" }]} locale={locale} />
      </PageHeader>

      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener"
          className="-mt-1 mb-8 inline-flex h-12 items-center gap-2 rounded-full bg-whatsapp px-6 text-[15px] font-bold text-white md:mb-10"
        >
          <WhatsAppIcon className="h-5 w-5" />
          {t("askWhatsapp")}
        </a>
      )}

      <h2 className="mb-5 font-wide text-[24px] font-bold text-ink md:text-[30px]">{t("pricesTitle")}</h2>
      {result.cars.length > 0 ? (
        <CarGrid cars={result.cars} linker={linker} chauffeur />
      ) : (
        <p className="rounded-card bg-white px-6 py-10 text-center text-[15px] text-steel ring-1 ring-line">{t("empty")}</p>
      )}

      <div className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-12 lg:gap-10">
        <section className="lg:col-span-7">
          {plainText(description, 40) && (
            <div className="rounded-card bg-white p-5 ring-1 ring-line sm:p-8">
              {!native && <EnglishOnlyNotice className="mb-5" />}
              <div className="rich" lang={native ? undefined : "en"} dir={native ? undefined : "ltr"} dangerouslySetInnerHTML={{ __html: description }} />
            </div>
          )}
        </section>
        <section className="lg:col-span-5" aria-labelledby="chauffeur-form">
          <div className="rounded-card bg-white p-5 ring-1 ring-line md:p-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <h2 id="chauffeur-form" className="font-wide text-[22px] font-bold text-ink">
              {t("formTitle")}
            </h2>
            <p className="mb-5 mt-1 text-[14px] text-steel">{t("formText")}</p>
            <LeadForm
              source="chauffeur"
              defaultDriver
              showDriverOption={false}
              whatsappNumber={contact.whatsapp ? digitsOnly(contact.whatsapp) : null}
            />
          </div>
        </section>
      </div>

      {result.cars.length > 0 && (
        <JsonLd data={itemListSchema(result.cars.map((c) => absoluteUrl(localePath(`/cars/${c.slug}`, locale))))} />
      )}
    </div>
  );
}
