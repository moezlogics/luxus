import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getContactInfo, getPageMeta, getSiteSettings } from "@/lib/queries/site";
import { isTranslated, tr, type Locale } from "@/lib/i18n-content";
import { buildMetadata } from "@/lib/seo";
import { businessSchema } from "@/lib/schema";
import { digitsOnly, formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { JsonLd } from "@/components/site/JsonLd";
import { LeadForm } from "@/components/site/LeadForm";
import { SOCIAL_ICONS, WhatsAppIcon } from "@/components/site/icons";
import { Breadcrumbs, PageHeader } from "@/components/site/ui";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [meta, t] = await Promise.all([getPageMeta("CONTACT"), getTranslations({ locale, namespace: "contact" })]);
  return buildMetadata({
    locale,
    path: "/company/contact",
    title: (meta && tr<string>(meta, "title", locale)) || t("title"),
    description: (meta && tr<string>(meta, "description", locale)) || t("subtitle"),
    keywords: meta ? tr<string>(meta, "keywords", locale) : null,
    image: meta?.ogImage,
    arabicReady: isTranslated("metadata", meta),
    noindex: meta?.noindex,
  });
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings, contact] = await Promise.all([getTranslations("contact"), getSiteSettings(), getContactInfo()]);

  const whatsapp = waLink(contact.whatsapp);
  const phone = telLink(contact.phone);
  const address = (locale === "ar" && settings.ADDRESS_AR) || settings.ADDRESS_EN;
  const hours = settings.open247 ? t("open247") : settings.OPENING_HOURS;

  const rows = [
    whatsapp && {
      key: "wa",
      href: whatsapp,
      external: true,
      icon: <WhatsAppIcon className="h-5 w-5 text-whatsapp" />,
      label: t("whatsapp"),
      value: formatPhone(contact.whatsapp),
      hint: t("whatsappHint"),
    },
    phone && {
      key: "tel",
      href: phone,
      external: false,
      icon: <Phone className="h-5 w-5 text-ink" />,
      label: contact.phoneLabel ? `${t("phone")} (${contact.phoneLabel})` : t("phone"),
      value: formatPhone(contact.phone),
      hint: t("phoneHint"),
    },
    contact.email && {
      key: "mail",
      href: `mailto:${contact.email}`,
      external: false,
      icon: <Mail className="h-5 w-5 text-ink" />,
      label: t("email"),
      value: contact.email,
      hint: t("emailHint"),
    },
  ].filter(Boolean) as { key: string; href: string; external: boolean; icon: React.ReactNode; label: string; value: string; hint: string }[];

  return (
    <div className="container pb-8">
      <JsonLd data={businessSchema(settings, contact, locale)} />
      <PageHeader title={t("title")} subtitle={t("subtitle")}>
        <Breadcrumbs items={[{ name: t("title"), path: "/company/contact" }]} locale={locale} />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-4 lg:col-span-6">
          <ul className="grid gap-2">
            {rows.map((r) => (
              <li key={r.key}>
                <a
                  href={r.href}
                  {...(r.external ? { target: "_blank", rel: "noopener" } : {})}
                  className="flex items-center gap-4 rounded-card bg-white p-4 ring-1 ring-line transition hover:shadow-lift hover:ring-ink/20"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface">{r.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] text-steel">{r.label}</span>
                    <span className="block truncate text-[17px] font-bold text-ink tabular" dir="ltr">
                      {r.value}
                    </span>
                  </span>
                  <span className="hidden text-[13px] text-steel sm:block">{r.hint}</span>
                </a>
              </li>
            ))}
          </ul>

          <dl className="space-y-5 rounded-card bg-white p-5 ring-1 ring-line empty:hidden md:p-6">
            {address && (
              <div className="flex gap-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-steel" aria-hidden />
                <div>
                  <dt className="text-[13px] text-steel">{t("address")}</dt>
                  <dd className="mt-1 whitespace-pre-line text-[15px] leading-6 text-ink">{address}</dd>
                  {settings.MAP_URL && (
                    <dd className="mt-2">
                      <a href={settings.MAP_URL} target="_blank" rel="noopener" className="text-[14px] font-semibold text-brand underline underline-offset-4">
                        {t("directions")}
                      </a>
                    </dd>
                  )}
                </div>
              </div>
            )}
            {hours && (
              <div className="flex gap-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-steel" aria-hidden />
                <div>
                  <dt className="text-[13px] text-steel">{t("hours")}</dt>
                  <dd className="mt-1 text-[15px] text-ink">{hours}</dd>
                </div>
              </div>
            )}
          </dl>

          {settings.socialLinks.length > 0 && (
            <div className="rounded-card bg-white p-5 ring-1 ring-line md:p-6">
              <p className="text-[13px] font-bold text-steel">{t("social")}</p>
              <ul className="mt-3 flex gap-2">
                {settings.socialLinks.map((s) => {
                  const Icon = SOCIAL_ICONS[s.network];
                  return (
                    <li key={s.network}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener"
                        aria-label={s.network}
                        className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink ring-1 ring-line hover:ring-ink/25"
                      >
                        {Icon ? <Icon className="h-5 w-5" /> : s.network.slice(0, 2)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <section className="lg:col-span-6" aria-labelledby="contact-form">
          <div className="rounded-card bg-white p-5 ring-1 ring-line md:p-7">
            <h2 id="contact-form" className="font-wide text-[22px] font-bold text-ink">
              {t("formTitle")}
            </h2>
            <p className="mb-5 mt-1 text-[14px] text-steel">{t("formText")}</p>
            <LeadForm source="contact" whatsappNumber={contact.whatsapp ? digitsOnly(contact.whatsapp) : null} />
          </div>
        </section>
      </div>
    </div>
  );
}
