import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/queries/site";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getSiteSettings();
  return {
    name: settings.SITE_NAME,
    short_name: settings.SITE_NAME.replace(/\s*car rental\s*/i, "") || settings.SITE_NAME,
    description: settings.FOOTER_DESCRIPTION_EN,
    start_url: "/",
    display: "standalone",
    background_color: settings.BRAND_SURFACE || "#F2F3F5",
    theme_color: settings.BRAND_SURFACE || "#F2F3F5",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
