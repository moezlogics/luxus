/**
 * Site-wide settings stored in the KeyValuePair table and edited from
 * /admin/settings. This file is safe to import from client components
 * (no server-only code): it only holds the key list, defaults and parsing.
 */

export const SETTING_FIELDS = {
  // Branding
  SITE_NAME: { group: "branding", label: "Site name", type: "text" },
  SITE_TAGLINE: { group: "branding", label: "Tagline (English)", type: "text" },
  SITE_TAGLINE_AR: { group: "branding", label: "Tagline (Arabic)", type: "text", dir: "rtl" },
  SITE_LOGO: { group: "branding", label: "Logo (for light backgrounds)", type: "image" },
  SITE_LOGO_DARK: { group: "branding", label: "Logo (for dark backgrounds)", type: "image" },
  SITE_FAVICON: { group: "branding", label: "Favicon / app icon (square PNG, 512×512)", type: "image" },
  BRAND_PRIMARY: { group: "branding", label: "Brand colour (buttons, links, highlights)", type: "color" },
  BRAND_DARK: { group: "branding", label: "Dark colour (text, tab bar, footer, dark buttons)", type: "color" },
  BRAND_HIGHLIGHT: { group: "branding", label: "Soft highlight (selected tab, badges)", type: "color" },
  BRAND_SURFACE: { group: "branding", label: "Page background (behind the white cards)", type: "color" },
  DEFAULT_OG_IMAGE: { group: "branding", label: "Default social share image (1200×630)", type: "image" },

  // Business
  ADDRESS_EN: { group: "business", label: "Address (English)", type: "textarea" },
  ADDRESS_AR: { group: "business", label: "Address (Arabic)", type: "textarea", dir: "rtl" },
  ADDRESS_LOCALITY: { group: "business", label: "City", type: "text" },
  ADDRESS_REGION: { group: "business", label: "Emirate / region", type: "text" },
  ADDRESS_COUNTRY: { group: "business", label: "Country code (ISO, e.g. AE)", type: "text" },
  GEO_LAT: { group: "business", label: "Latitude", type: "text" },
  GEO_LNG: { group: "business", label: "Longitude", type: "text" },
  MAP_URL: { group: "business", label: "Google Maps link (business profile)", type: "url" },
  OPEN_24_7: { group: "business", label: "Open 24/7", type: "boolean" },
  OPENING_HOURS: { group: "business", label: "Opening hours (shown when not 24/7), e.g. Mon–Sat 9:00–21:00", type: "text" },
  PRICE_RANGE: { group: "business", label: "Price range for search engines (e.g. AED 130 – AED 3,500 per day)", type: "text" },
  WHATSAPP_TEMPLATE: {
    group: "business",
    label: "WhatsApp message. Use {car}, {price} and {url} as placeholders",
    type: "textarea",
  },

  // Social
  SOCIAL_INSTAGRAM: { group: "social", label: "Instagram URL", type: "url" },
  SOCIAL_FACEBOOK: { group: "social", label: "Facebook URL", type: "url" },
  SOCIAL_TIKTOK: { group: "social", label: "TikTok URL", type: "url" },
  SOCIAL_YOUTUBE: { group: "social", label: "YouTube URL", type: "url" },
  SOCIAL_X: { group: "social", label: "X (Twitter) URL", type: "url" },
  SOCIAL_LINKEDIN: { group: "social", label: "LinkedIn URL", type: "url" },

  // SEO & tracking
  TITLE_SUFFIX: { group: "seo", label: "Title suffix added to page titles", type: "text" },
  GA_ID: { group: "seo", label: "Google Analytics 4 measurement ID (G-XXXX)", type: "text" },
  GSC_VERIFICATION: { group: "seo", label: "Google Search Console verification code", type: "text" },
  BING_VERIFICATION: { group: "seo", label: "Bing Webmaster verification code", type: "text" },

  // Languages
  ARABIC_ENABLED: { group: "languages", label: "Arabic language switch", type: "boolean" },
  AUTO_TRANSLATE: {
    group: "languages",
    label: "Translate cars into Arabic automatically when they are saved (free, uses Chrome's built-in translator)",
    type: "boolean",
  },

  // Footer
  FOOTER_DESCRIPTION_EN: { group: "footer", label: "Footer description (English)", type: "textarea" },
  FOOTER_DESCRIPTION_AR: { group: "footer", label: "Footer description (Arabic)", type: "textarea", dir: "rtl" },
} as const satisfies Record<
  string,
  { group: SettingGroup; label: string; type: SettingType; dir?: "rtl" }
>;

export type SettingGroup = "branding" | "business" | "social" | "seo" | "languages" | "footer";
export type SettingType = "text" | "textarea" | "image" | "color" | "url" | "boolean";
export type SettingKey = keyof typeof SETTING_FIELDS;

export const SETTING_GROUPS: { id: SettingGroup; label: string; hint: string }[] = [
  { id: "branding", label: "Branding", hint: "Name, logo, colours and the image used when pages are shared." },
  { id: "business", label: "Business details", hint: "Used in the footer, contact page and Google's local business data." },
  { id: "social", label: "Social profiles", hint: "Linked from the footer and sent to Google as official profiles." },
  { id: "seo", label: "SEO & tracking", hint: "Analytics and search console verification." },
  { id: "languages", label: "Languages", hint: "Turn the Arabic site and automatic translation on or off." },
  { id: "footer", label: "Footer", hint: "Short description shown under the logo in the footer." },
];

export const SETTING_DEFAULTS: Record<SettingKey, string> = {
  SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME || "Luxus Car Rental",
  SITE_TAGLINE: "Luxury, sports and family car rental in Dubai",
  SITE_TAGLINE_AR: "تأجير السيارات الفاخرة والرياضية والعائلية في دبي",
  SITE_LOGO: "",
  SITE_LOGO_DARK: "",
  SITE_FAVICON: "",
  BRAND_PRIMARY: "#946A40",
  BRAND_DARK: "#1F2328",
  BRAND_HIGHLIGHT: "#EBDDCB",
  BRAND_SURFACE: "#F2F3F5",
  DEFAULT_OG_IMAGE: "",
  ADDRESS_EN: "",
  ADDRESS_AR: "",
  ADDRESS_LOCALITY: "Dubai",
  ADDRESS_REGION: "Dubai",
  ADDRESS_COUNTRY: "AE",
  GEO_LAT: "",
  GEO_LNG: "",
  MAP_URL: "",
  OPEN_24_7: "true",
  OPENING_HOURS: "",
  PRICE_RANGE: "",
  WHATSAPP_TEMPLATE: "Hi, I'd like to rent the {car} ({price}).\n{url}",
  SOCIAL_INSTAGRAM: "https://www.instagram.com/luxuscarrentaldubai",
  SOCIAL_FACEBOOK: "https://www.facebook.com/luxuscarrentaldubai",
  SOCIAL_TIKTOK: "",
  SOCIAL_YOUTUBE: "",
  SOCIAL_X: "",
  SOCIAL_LINKEDIN: "",
  TITLE_SUFFIX: process.env.NEXT_PUBLIC_SITE_NAME || "Luxus Car Rental",
  GA_ID: process.env.NEXT_PUBLIC_GA_ID || "",
  GSC_VERIFICATION: "",
  BING_VERIFICATION: "",
  ARABIC_ENABLED: "true",
  AUTO_TRANSLATE: "true",
  FOOTER_DESCRIPTION_EN:
    "Luxus Car Rental is a Dubai-based rental company offering luxury, sports, SUV and family cars, with or without a chauffeur. Daily, weekly and monthly rentals with delivery across Dubai.",
  FOOTER_DESCRIPTION_AR:
    "لوكسس لتأجير السيارات شركة مقرها دبي، توفر السيارات الفاخرة والرياضية وسيارات الدفع الرباعي والسيارات العائلية، مع سائق أو بدونه. إيجار يومي وأسبوعي وشهري مع التوصيل داخل دبي.",
};

export type SiteSettings = Record<SettingKey, string> & {
  arabicEnabled: boolean;
  open247: boolean;
  logo: string;
  logoDark: string;
  socialLinks: { network: string; url: string }[];
};

export function parseSettings(map: Record<string, string>): SiteSettings {
  const raw = {} as Record<SettingKey, string>;
  for (const key of Object.keys(SETTING_DEFAULTS) as SettingKey[]) {
    const v = map[key];
    raw[key] = v !== undefined && v !== null && v.trim() !== "" ? v : SETTING_DEFAULTS[key];
  }
  // Booleans keep an explicit "false" from the DB
  for (const key of ["ARABIC_ENABLED", "AUTO_TRANSLATE", "OPEN_24_7"] as const) {
    if (map[key] === "false" || map[key] === "true") raw[key] = map[key];
  }
  const socialLinks = (
    [
      ["Instagram", raw.SOCIAL_INSTAGRAM],
      ["Facebook", raw.SOCIAL_FACEBOOK],
      ["TikTok", raw.SOCIAL_TIKTOK],
      ["YouTube", raw.SOCIAL_YOUTUBE],
      ["X", raw.SOCIAL_X],
      ["LinkedIn", raw.SOCIAL_LINKEDIN],
    ] as const
  )
    .filter(([, url]) => !!url)
    .map(([network, url]) => ({ network, url }));

  return {
    ...raw,
    arabicEnabled: raw.ARABIC_ENABLED !== "false",
    open247: raw.OPEN_24_7 !== "false",
    logo: raw.SITE_LOGO || "/images/luxuslogo.png",
    logoDark: raw.SITE_LOGO_DARK || raw.SITE_LOGO || "/images/luxuslogo.png",
    socialLinks,
  };
}

/** "#946A40" -> "30 40% 42%" for CSS variables used by Tailwind */
export function hexToHslTriplet(hex: string | null | undefined): string | null {
  if (!hex) return null;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
