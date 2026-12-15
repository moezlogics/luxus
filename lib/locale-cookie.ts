/** Cookie holding the visitor's language choice ("ar"); absent means English. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Switch the site language in the browser and reload the same page. */
export function switchLocale(locale: "en" | "ar") {
  if (locale === "ar") {
    document.cookie = `${LOCALE_COOKIE}=ar; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  } else {
    document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0; samesite=lax`;
  }
  window.location.reload();
}
