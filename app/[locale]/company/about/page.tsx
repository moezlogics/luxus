import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getSystemPage } from "@/lib/queries/content";
import { getBrandsWithCounts } from "@/lib/queries/catalog";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import type { Locale } from "@/lib/i18n-content";
import { businessSchema } from "@/lib/schema";
import { waLink } from "@/lib/whatsapp";
import { CmsArticle, cmsMetadata } from "@/components/site/CmsArticle";
import { JsonLd } from "@/components/site/JsonLd";
import { WhatsAppIcon } from "@/components/site/icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const page = await getSystemPage("about");
  return page ? cmsMetadata(page, locale, "/company/about") : {};
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [page, t, tn, settings, contact, brands] = await Promise.all([
    getSystemPage("about"),
    getTranslations("about"),
    getTranslations("nav"),
    getSiteSettings(),
    getContactInfo(),
    getBrandsWithCounts(),
  ]);
  if (!page) notFound();
  const totalCars = brands.reduce((n, b) => n + b.carCount, 0);
  const whatsapp = waLink(contact.whatsapp);

  return (
    <>
      <JsonLd data={businessSchema(settings, contact, locale)} />
      <CmsArticle page={page} locale={locale} path="/company/about">
        {totalCars > 0 && (
          <dl className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface p-4 md:p-5">
              <dt className="text-[13px] font-semibold text-steel">{t("fleet")}</dt>
              <dd className="mt-1 font-wide text-[30px] font-bold text-ink tabular">{totalCars}</dd>
            </div>
            <div className="rounded-2xl bg-surface p-4 md:p-5">
              <dt className="text-[13px] font-semibold text-steel">{t("brands")}</dt>
              <dd className="mt-1 font-wide text-[30px] font-bold text-ink tabular">{brands.length}</dd>
            </div>
          </dl>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/cars" className="inline-flex h-12 items-center rounded-full bg-asphalt px-6 text-[15px] font-bold text-white hover:opacity-90">
            {t("browseCars")}
          </Link>
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener" className="inline-flex h-12 items-center gap-2 rounded-full bg-whatsapp px-6 text-[15px] font-bold text-white hover:opacity-90">
              <WhatsAppIcon className="h-5 w-5" />
              {tn("chat")}
            </a>
          ) : (
            <Link href="/company/contact" className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-bold text-ink ring-1 ring-line">
              {tn("contact")}
            </Link>
          )}
        </div>
      </CmsArticle>
    </>
  );
}
