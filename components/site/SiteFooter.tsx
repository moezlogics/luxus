import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { getBrandsWithCounts, getCategoriesWithCounts } from "@/lib/queries/catalog";
import { tr } from "@/lib/i18n-content";
import { mediaUrl } from "@/lib/url";
import { formatPhone, telLink, waLink } from "@/lib/whatsapp";
import { Phone } from "lucide-react";
import { SOCIAL_ICONS, WhatsAppIcon } from "./icons";

type Href = Parameters<typeof Link>[0]["href"];

export async function SiteFooter() {
  const locale = (await getLocale()) as "en" | "ar";
  const [t, nav, settings, contact, brands, categories] = await Promise.all([
    getTranslations("footer"),
    getTranslations("nav"),
    getSiteSettings(),
    getContactInfo(),
    getBrandsWithCounts(),
    getCategoriesWithCounts(),
  ]);
  const topTypes = [...categories].sort((a, b) => b.carCount - a.carCount).slice(0, 6);
  const description = locale === "ar" ? settings.FOOTER_DESCRIPTION_AR : settings.FOOTER_DESCRIPTION_EN;
  const address = locale === "ar" ? settings.ADDRESS_AR || settings.ADDRESS_EN : settings.ADDRESS_EN;
  const topBrands = [...brands].sort((a, b) => b.carCount - a.carCount).slice(0, 6);

  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: t("explore"),
      links: [
        { href: "/cars", label: t("allCars") },
        { href: "/brands", label: t("byBrand") },
        { href: "/categories", label: t("byType") },
        { href: "/car-with-driver", label: t("withDriver") },
        { href: "/blog", label: t("guides") },
      ],
    },
    {
      title: nav("brands"),
      links: topBrands.map((b) => ({ href: `/brands/${b.slug}`, label: b.name })),
    },
    {
      title: nav("types"),
      links: topTypes.map((c) => ({ href: `/categories/${c.slug}`, label: tr<string>(c, "name", locale) })),
    },
    {
      title: t("company"),
      links: [
        { href: "/company/about", label: t("about") },
        { href: "/company/contact", label: t("contactUs") },
        { href: "/legal/terms-conditions", label: t("terms") },
        { href: "/legal/privacy-policy", label: t("privacy") },
        { href: "/legal/terms-of-use", label: t("termsOfUse") },
      ],
    },
  ];

  const whatsapp = waLink(contact.whatsapp);
  const phone = telLink(contact.phone);
  const tagline = locale === "ar" ? settings.SITE_TAGLINE_AR || settings.SITE_TAGLINE : settings.SITE_TAGLINE;

  return (
    <footer className="mt-10 rounded-t-[32px] bg-asphalt pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] text-white/70 md:mt-16 md:pb-0">
      {(whatsapp || phone) && (
        <div className="container pt-8 md:pt-12">
          <div className="flex flex-col gap-5 rounded-[24px] bg-white/[0.06] p-5 ring-1 ring-white/10 md:flex-row md:items-center md:justify-between md:p-7">
            <div>
              <p className="font-wide text-[22px] font-bold leading-tight text-white md:text-[28px]">{tagline}</p>
              <p className="mt-1 text-[14px]">{settings.open247 ? t("open247") : settings.OPENING_HOURS}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-whatsapp px-5 text-[15px] font-bold text-white transition-opacity hover:opacity-90"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  {nav("chat")}
                </a>
              )}
              {phone && (
                <a
                  href={phone}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-ink transition-opacity hover:opacity-90"
                >
                  <Phone className="h-[18px] w-[18px]" aria-hidden />
                  {nav("call")}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="container grid gap-10 py-10 md:grid-cols-12 md:py-14">
        <div className="md:col-span-12 lg:col-span-3">
          <Image
            src={mediaUrl(settings.logoDark)}
            alt={settings.SITE_NAME}
            width={160}
            height={70}
            className="h-12 w-auto rounded-xl bg-white p-1.5"
          />
          <p className="mt-5 max-w-sm text-[14px] leading-6 text-pretty">{description}</p>
          {settings.socialLinks.length > 0 && (
            <ul className="mt-6 flex gap-2">
              {settings.socialLinks.map(({ network, url }) => {
                const Icon = SOCIAL_ICONS[network];
                return (
                  <li key={network}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener me"
                      aria-label={network}
                      className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.08] text-white/85 transition-colors hover:bg-white hover:text-ink"
                    >
                      {Icon ? <Icon className="h-[18px] w-[18px]" /> : network[0]}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-8 lg:col-span-6">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="text-[14px] font-bold text-white">{col.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href as Href} className="text-[14px] transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="md:col-span-4 lg:col-span-3">
          <h2 className="text-[14px] font-bold text-white">{t("contact")}</h2>
          <ul className="mt-4 space-y-3 text-[14px]">
            {contact.all.map((c) => {
              const href =
                c.type === "EMAIL" ? `mailto:${c.value}` : c.type === "WHATSAPP" ? waLink(c.value) : telLink(c.value);
              return (
                <li key={c.id}>
                  <span className="block text-[12px] text-white/50">{c.type === "WHATSAPP" ? nav("chat") : c.title}</span>
                  <a href={href || undefined} dir="ltr" className="font-semibold text-white transition-colors hover:text-white/80">
                    {c.type === "EMAIL" ? c.value : formatPhone(c.value)}
                  </a>
                </li>
              );
            })}
            {address && <li className="whitespace-pre-line leading-6">{address}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container py-5 text-[13px] text-white/50">
          {t("rights", { year: new Date().getFullYear(), name: settings.SITE_NAME })}
        </div>
      </div>
    </footer>
  );
}
