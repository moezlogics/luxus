import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Archivo, IBM_Plex_Sans_Arabic, Manrope } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { GoogleAnalytics } from "@next/third-parties/google";
import { routing } from "@/i18n/routing";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { hexToHslTriplet } from "@/lib/settings";
import { absoluteUrl, mediaUrl, SITE_URL } from "@/lib/url";
import { waLink } from "@/lib/whatsapp";
import { CurrencyProvider } from "@/components/site/currency";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { BottomNav } from "@/components/site/nav-client";

/** Headings and prices: Archivo's wide cut. Reading text: Manrope. */
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F2F3F5",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const icon = settings.SITE_FAVICON ? mediaUrl(settings.SITE_FAVICON) : "/icon.png";
  const other: Record<string, string> = {};
  if (settings.BING_VERIFICATION) other["msvalidate.01"] = settings.BING_VERIFICATION;
  return {
    metadataBase: new URL(SITE_URL),
    applicationName: settings.SITE_NAME,
    icons: {
      icon: [{ url: icon }],
      apple: [{ url: settings.SITE_FAVICON ? icon : "/apple-icon.png" }],
    },
    verification: {
      google: settings.GSC_VERIFICATION || undefined,
      other,
    },
    formatDetection: { telephone: false },
    openGraph: { images: [absoluteUrl(mediaUrl(settings.DEFAULT_OG_IMAGE || settings.logo))] },
  };
}

/** Only the namespaces used by client components are sent to the browser. */
const CLIENT_NAMESPACES = ["nav", "common", "cars", "car", "lead"] as const;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [messages, settings, contact, t] = await Promise.all([
    getMessages(),
    getSiteSettings(),
    getContactInfo(),
    getTranslations("nav"),
  ]);
  const clientMessages = Object.fromEntries(CLIENT_NAMESPACES.map((ns) => [ns, messages[ns]]));
  // Colours from Admin → Site settings → Branding.
  const theme = {
    "--brand": hexToHslTriplet(settings.BRAND_PRIMARY),
    "--asphalt": hexToHslTriplet(settings.BRAND_DARK),
    "--highlight": hexToHslTriplet(settings.BRAND_HIGHLIGHT),
    "--surface": hexToHslTriplet(settings.BRAND_SURFACE),
  };
  const themeCss = Object.entries(theme)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}:${v};`)
    .join("");

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${archivo.variable} ${manrope.variable} ${plexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>{themeCss && <style>{`:root{${themeCss}}`}</style>}</head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider messages={clientMessages}>
          <CurrencyProvider>
            <SiteHeader />
            <main id="main">{children}</main>
            <SiteFooter />
            <BottomNav whatsapp={waLink(contact.whatsapp)} />
          </CurrencyProvider>
        </NextIntlClientProvider>
        {settings.GA_ID && <GoogleAnalytics gaId={settings.GA_ID} />}
      </body>
    </html>
  );
}
