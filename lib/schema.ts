import "server-only";
import type { SiteSettings } from "@/lib/settings";
import type { ContactInfo } from "@/lib/queries/site";
import { absoluteUrl, localePath, mediaUrl, SITE_URL } from "@/lib/url";
import { digitsOnly } from "@/lib/whatsapp";
import type { Locale } from "@/lib/i18n-content";

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** The business as a local AutoRental (a LocalBusiness subtype). */
export function businessSchema(settings: SiteSettings, contact: ContactInfo, locale: Locale) {
  const address = locale === "ar" ? settings.ADDRESS_AR || settings.ADDRESS_EN : settings.ADDRESS_EN;
  const sameAs = [...settings.socialLinks.map((s) => s.url), settings.MAP_URL].filter(Boolean);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    "@id": ORG_ID,
    name: settings.SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl(mediaUrl(settings.logo)),
    image: absoluteUrl(mediaUrl(settings.DEFAULT_OG_IMAGE || settings.logo)),
    description: locale === "ar" ? settings.FOOTER_DESCRIPTION_AR : settings.FOOTER_DESCRIPTION_EN,
    areaServed: { "@type": "City", name: "Dubai" },
    currenciesAccepted: "AED",
    knowsLanguage: ["en", "ar"],
  };
  if (contact.phone) data.telephone = `+${digitsOnly(contact.phone)}`;
  if (contact.email) data.email = contact.email;
  if (settings.PRICE_RANGE) data.priceRange = settings.PRICE_RANGE;
  if (address) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: address.replace(/\n/g, ", "),
      addressLocality: settings.ADDRESS_LOCALITY,
      addressRegion: settings.ADDRESS_REGION,
      addressCountry: settings.ADDRESS_COUNTRY,
    };
  }
  const lat = parseFloat(settings.GEO_LAT);
  const lng = parseFloat(settings.GEO_LNG);
  if (Number.isFinite(lat) && Number.isFinite(lng)) data.geo = { "@type": "GeoCoordinates", latitude: lat, longitude: lng };
  if (settings.MAP_URL) data.hasMap = settings.MAP_URL;
  if (settings.open247) {
    data.openingHoursSpecification = {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    };
  }
  if (sameAs.length) data.sameAs = sameAs;
  const points = [];
  if (contact.phone) points.push({ "@type": "ContactPoint", telephone: `+${digitsOnly(contact.phone)}`, contactType: "reservations", availableLanguage: ["English", "Arabic"] });
  if (contact.whatsapp && contact.whatsapp !== contact.phone) points.push({ "@type": "ContactPoint", telephone: `+${digitsOnly(contact.whatsapp)}`, contactType: "customer service", availableLanguage: ["English", "Arabic"] });
  if (points.length) data.contactPoint = points;
  return data;
}

export function websiteSchema(settings: SiteSettings, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: settings.SITE_NAME,
    url: SITE_URL,
    inLanguage: locale === "ar" ? "ar-AE" : "en-AE",
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(localePath("/cars", locale))}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(localePath(it.path, locale)),
    })),
  };
}

export function itemListSchema(urls: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: urls.map((url, i) => ({ "@type": "ListItem", position: i + 1, url })),
  };
}
