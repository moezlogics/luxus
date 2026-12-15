import type { Locale } from "./i18n-content";

/** Public origin without trailing slash, e.g. https://luxuscarrental.com */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://luxuscarrental.com").replace(/\/+$/, "");

/**
 * Public path of a page. Every page has one URL in both languages (the
 * language lives in a cookie), so the locale never changes the path; the
 * argument is kept so callers stay explicit about which language they render.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function localePath(path: string, _locale?: Locale): string {
  const clean = path === "" || path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return clean || "/";
}

export function absoluteUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) {
    // Old records point at localhost or the dev port; rewrite them to the site.
    return pathOrUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, SITE_URL);
  }
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/**
 * Path for an image stored in the DB. Uploads are saved as "/uploads/...",
 * but a few records hold absolute localhost URLs from development.
 */
export function mediaUrl(src: string | null | undefined): string {
  if (!src) return "";
  const local = src.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/.*)$/i);
  if (local) return local[1];
  if (/^https?:\/\//i.test(src)) {
    const own = src.match(/^https?:\/\/(?:www\.)?luxuscarrental\.com(\/.*)$/i);
    return own ? own[1] : src;
  }
  return src.startsWith("/") ? src : `/${src}`;
}

/**
 * Admin-entered canonical URLs are mostly self-references written in old URL
 * formats (/en/cars/x, /cars/x). Return a canonical path only when it points
 * somewhere else on purpose; otherwise null so the computed one is used.
 */
export function canonicalOverride(stored: string | null | undefined, expectedPath: string): string | null {
  if (!stored || !stored.trim()) return null;
  let value = stored.trim();
  const sameHost = value.match(/^https?:\/\/(?:www\.)?luxuscarrental\.com(\/.*)?$/i);
  if (sameHost) value = sameHost[1] || "/";
  else if (/^https?:\/\//i.test(value)) return value; // deliberate cross-domain canonical
  value = value.replace(/^\/(en|ar)(?=\/|$)/, "") || "/";
  value = value.replace(/\/+$/, "") || "/";
  const expected = expectedPath.replace(/\/+$/, "") || "/";
  return value === expected ? null : value;
}
