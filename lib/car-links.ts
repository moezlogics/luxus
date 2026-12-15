import "server-only";
import type { SiteSettings } from "@/lib/settings";
import type { ContactInfo } from "@/lib/queries/site";
import type { CarPrices } from "@/lib/pricing";
import { formatMoney } from "@/lib/pricing";
import { absoluteUrl, localePath } from "@/lib/url";
import { fillTemplate, waLink } from "@/lib/whatsapp";
import type { Locale } from "@/lib/i18n-content";

/** Pre-filled WhatsApp message for a car, from the admin template. */
export function carWhatsappLink(
  settings: SiteSettings,
  contact: ContactInfo,
  car: { title: string; slug: string; prices: CarPrices },
  locale: Locale,
): string | null {
  const number = contact.whatsapp || contact.phone;
  if (!number) return null;
  const price = car.prices.daily ? `${formatMoney(car.prices.daily, "AED", "en")}/day` : "";
  const text = fillTemplate(settings.WHATSAPP_TEMPLATE, {
    car: car.title,
    price,
    url: absoluteUrl(localePath(`/cars/${car.slug}`, locale)),
  });
  return waLink(number, text);
}

export function makeCarLinker(settings: SiteSettings, contact: ContactInfo, locale: Locale) {
  return (car: { title: string; slug: string; prices: CarPrices }) => carWhatsappLink(settings, contact, car, locale);
}
