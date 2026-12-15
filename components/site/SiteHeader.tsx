import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getContactInfo, getSiteSettings } from "@/lib/queries/site";
import { mediaUrl } from "@/lib/url";
import { telLink, waLink } from "@/lib/whatsapp";
import { CurrencySwitch } from "./currency";
import { WhatsAppIcon } from "./icons";
import { DesktopNav, LanguageToggle, MobileMenu } from "./nav-client";

export async function SiteHeader() {
  const [t, settings, contact] = await Promise.all([getTranslations("nav"), getSiteSettings(), getContactInfo()]);
  const whatsapp = waLink(contact.whatsapp);
  const phone = telLink(contact.phone);

  const primary = [
    { href: "/cars", label: t("cars") },
    { href: "/brands", label: t("brands") },
    { href: "/categories", label: t("types") },
    { href: "/car-with-driver", label: t("withDriver") },
    { href: "/blog", label: t("blog") },
  ];
  const secondary = [
    { href: "/company/about", label: t("about") },
    { href: "/company/contact", label: t("contact") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-white/90 backdrop-blur-xl supports-[backdrop-filter]:bg-white/80">
      <div className="container flex h-header items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center" aria-label={settings.SITE_NAME}>
          <Image
            src={mediaUrl(settings.logo)}
            alt={settings.SITE_NAME}
            width={160}
            height={70}
            priority
            className="h-10 w-auto md:h-12"
          />
        </Link>

        <div className="flex flex-1 justify-center">
          <DesktopNav links={primary} label={t("menu")} />
        </div>

        <div className="flex items-center gap-2">
          {settings.arabicEnabled && <LanguageToggle compact />}
          <CurrencySwitch className="hidden md:inline-flex" />
          <Link
            href="/company/contact"
            className="hidden h-10 items-center rounded-full px-3 text-[14px] font-semibold text-ink hover:bg-surface xl:inline-flex"
          >
            {t("contact")}
          </Link>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener"
              className="hidden h-11 items-center gap-2 rounded-full bg-asphalt pe-1.5 ps-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 md:inline-flex"
            >
              <WhatsAppIcon className="h-[18px] w-[18px] text-[#3ddc84]" />
              {t("chat")}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-ink">
                <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
              </span>
            </a>
          )}
          <MobileMenu
            links={[{ href: "/", label: t("home") }, ...primary]}
            secondary={secondary}
            whatsapp={whatsapp}
            phone={phone}
            arabicEnabled={settings.arabicEnabled}
          />
        </div>
      </div>
    </header>
  );
}
