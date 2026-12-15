import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "./lib/prisma";
import { LOCALE_COOKIE } from "./lib/locale-cookie";

/**
 * One URL per page, in both languages.
 *
 * Every page has a single address (/cars/bentley-...). The language is the
 * visitor's choice, kept in the NEXT_LOCALE cookie and switched with the
 * language button; the proxy rewrites internally to /en/... or /ar/... so
 * pages are still pre-rendered once per language.
 *
 * - Search engines and link-preview bots always get English: the cookie is
 *   ignored for them and never set, so Arabic text is never indexed and no
 *   page exists twice.
 * - Old /en/... and /ar/... links 301 to the same page without the prefix;
 *   /ar links also switch the visitor to Arabic.
 * - ?lang=ar or ?lang=en switches language and drops the parameter, so an
 *   Arabic link can be shared on WhatsApp.
 * - Redirects managed in Admin → Redirects and the Arabic on/off switch are
 *   read from the database at most once a minute per server process.
 */
type RedirectRow = { id: string; destination: string; permanent: boolean };
let cache: { at: number; redirects: Map<string, RedirectRow>; arabicEnabled: boolean } | null = null;
const TTL_MS = 60_000;
const YEAR = 60 * 60 * 24 * 365;

async function loadConfig() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  try {
    const [rows, arabic] = await Promise.all([
      prisma.redirect.findMany({
        where: { isActive: true },
        select: { id: true, source: true, destination: true, permanent: true },
      }),
      prisma.keyValuePair.findUnique({ where: { key: "ARABIC_ENABLED" } }),
    ]);
    cache = {
      at: Date.now(),
      redirects: new Map(rows.map((r) => [normalize(r.source), r])),
      arabicEnabled: arabic?.value !== "false",
    };
  } catch {
    cache = cache ?? { at: Date.now(), redirects: new Map(), arabicEnabled: true };
  }
  return cache;
}

/** Crawlers and link-preview fetchers. They always get the English page. */
const BOT_UA =
  /bot|crawl|spider|slurp|mediapartners|adsbot|google-inspectiontool|googleother|bingpreview|facebookexternalhit|facebot|whatsapp|telegram|discord|skype|embedly|quora link preview|pinterest|vkshare|w3c_validator|lighthouse|chrome-lighthouse|headlesschrome|semrush|ahrefs|mj12|dotbot|petalbot|yandex|baidu|duckduck|applebot|amazonbot|gptbot|ccbot|claudebot|perplexity|bytespider/i;

function isBot(req: NextRequest) {
  return BOT_UA.test(req.headers.get("user-agent") ?? "");
}

function normalize(path: string) {
  let p = path.trim();
  try {
    p = decodeURI(p);
  } catch {}
  p = p.replace(/^https?:\/\/[^/]+/i, "");
  if (!p.startsWith("/")) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

function redirectTo(req: NextRequest, destination: string, status: 301 | 302 | 307) {
  if (/^https?:\/\//i.test(destination)) return NextResponse.redirect(destination, status);
  const url = req.nextUrl.clone();
  const [pathname, query] = destination.split("?");
  url.pathname = pathname;
  url.search = query !== undefined ? `?${query}` : "";
  return NextResponse.redirect(url, status);
}

function setLocaleCookie(res: NextResponse, locale: "en" | "ar") {
  if (locale === "en") res.cookies.delete(LOCALE_COOKIE);
  else res.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return res;
}

export default async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const config = await loadConfig();
  const bot = isBot(req);
  // Bots never get the Arabic cookie, wherever they come from.
  const arabicFor = (res: NextResponse) => (config.arabicEnabled && !bot ? setLocaleCookie(res, "ar") : res);

  // Strip an old language prefix: /en/x and /ar/x become /x.
  let prefixLocale: "en" | "ar" | null = null;
  let path = pathname;
  const prefix = pathname.match(/^\/(en|ar)(?=\/|$)/);
  if (prefix) {
    prefixLocale = prefix[1] as "en" | "ar";
    path = pathname.slice(3) || "/";
  }

  const hit = config.redirects.get(normalize(path));
  if (hit) {
    prisma.redirect
      .update({ where: { id: hit.id }, data: { hits: { increment: 1 }, lastHitAt: new Date() } })
      .catch(() => {});
    const res = redirectTo(req, hit.destination, hit.permanent ? 301 : 302);
    return prefixLocale === "ar" ? arabicFor(res) : res;
  }

  if (prefixLocale) {
    const res = redirectTo(req, path + req.nextUrl.search, 301);
    return prefixLocale === "ar" ? arabicFor(res) : res;
  }

  const lang = searchParams.get("lang");
  if (lang === "ar" || lang === "en") {
    const url = req.nextUrl.clone();
    url.searchParams.delete("lang");
    const res = NextResponse.redirect(url, 307);
    if (bot) return res;
    return lang === "ar" ? arabicFor(res) : setLocaleCookie(res, "en");
  }

  const wantsArabic = !bot && req.cookies.get(LOCALE_COOKIE)?.value === "ar";
  const locale: "en" | "ar" = wantsArabic && config.arabicEnabled ? "ar" : "en";

  const target = req.nextUrl.clone();
  target.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const headers = new Headers(req.headers);
  headers.set("X-NEXT-INTL-LOCALE", locale);
  const res = NextResponse.rewrite(target, { request: { headers } });
  // The same URL renders in either language depending on the cookie, so a
  // CDN must never store the HTML (Cloudflare honours CDN-Cache-Control).
  res.headers.set("CDN-Cache-Control", "no-store");
  if (wantsArabic && !config.arabicEnabled) res.cookies.delete(LOCALE_COOKIE);
  if (locale === "ar") res.headers.set("Content-Language", "ar");
  return res;
}

export const config = {
  // Everything except API routes, the admin, Next internals and files.
  matcher: ["/((?!api|admin|_next|_vercel|uploads|.*\\..*).*)"],
};
