import { getLocale, getTranslations } from "next-intl/server";
import { Search } from "lucide-react";
import { Link } from "@/i18n/routing";
import { isLocale } from "@/lib/i18n-content";
import { localePath } from "@/lib/url";
import { getSiteSettings } from "@/lib/queries/site";

export default async function LocaleNotFound() {
  const [t, th, raw, settings] = await Promise.all([getTranslations("notFound"), getTranslations("home"), getLocale(), getSiteSettings()]);
  const locale = isLocale(raw) ? raw : "en";
  return (
    <div className="container py-16 md:py-24">
      <title>{`${t("title")} | ${settings.SITE_NAME}`}</title>
      <div className="mx-auto max-w-xl">
        <p className="font-wide text-[64px] font-semibold leading-none text-line tabular">404</p>
        <h1 className="mt-4 font-wide text-[28px] font-semibold leading-tight text-ink md:text-[36px]">{t("title")}</h1>
        <p className="mt-3 text-[16px] leading-7 text-steel">{t("text")}</p>
        <form action={localePath("/cars", locale)} method="get" role="search" className="mt-7 flex gap-2">
          <label htmlFor="nf-q" className="sr-only">
            {th("searchButton")}
          </label>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden />
            <input
              id="nf-q"
              name="q"
              type="search"
              placeholder={th("searchPlaceholder")}
              className="h-12 w-full rounded-full bg-white pe-4 ps-11 text-[16px] font-semibold ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
          <button type="submit" className="h-12 rounded-full bg-asphalt px-6 text-[15px] font-bold text-white">
            {th("searchButton")}
          </button>
        </form>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
          <Link href="/cars" className="text-brand underline underline-offset-4">
            {t("cars")}
          </Link>
          <Link href="/" className="text-ink underline underline-offset-4">
            {t("home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
