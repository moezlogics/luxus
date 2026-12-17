# Luxus Car Rental: SEO audit, rebuild notes and deploy steps

December 2026. Covers the public site rebuild, the multilingual setup, the admin CMS and the items from the client's issue sheet.

## 1. What was wrong on the live site

Measured on luxuscarrental.com before the rebuild (pages saved on 14 Dec 2026).

| Area | Live site | Why it matters |
|---|---|---|
| Duplicate languages | Every page existed at `/en/...` and `/ar/...`, both self-canonical, with **no hreflang** anywhere. The sitemap listed 366 URLs: 183 English and 183 Arabic. | Google sees two copies of every page and has to guess which to rank. |
| Arabic pages were mostly English | `/ar` home: 2,872 Latin letters vs 1,908 Arabic. `/ar` car page: 4,139 Latin vs 500 Arabic. Arabic pages had English titles and English meta descriptions. | Thin, duplicate "Arabic" pages are a quality signal against the whole site. |
| Root URL | `/` returned an empty response (3 bytes); the real home was `/en`. | The strongest URL of the domain carried nothing. |
| Generic titles | `/en/cars` title was just "Luxus Car Rental". | Listing pages could not rank for "rent a car Dubai" queries. |
| Page weight | Home 1.7 MB of HTML, listing 950 KB, car page 800 KB. 79 `<img>` tags on the home page. | Slow on phones; Core Web Vitals. |
| robots.txt | `Allow: /` only. `/admin`, `/api` and filter URLs were crawlable. | Crawl budget spent on admin and endless filter combinations. |
| Prices | Weekly, monthly and chauffeur prices of **AED 1** were shown and sent to Google (placeholders for "not offered"). | Wrong prices on the page and in rich results. |
| Blog publish | New articles returned **404** until the next rebuild (pages were pre-built at build time only). | Issue sheet item 1. |
| Other | Sitemap link in the footer, encoding errors in titles ("Monthly vs Weekly Car Rental in Dubai � Which Is Better?"), URL typo `/cars/lamborghini-huracn-...`, no business address or map link anywhere. | |

## 2. Multilingual decision

**Implemented: one address per page, with a language switch. English is what Google indexes; Arabic is a visitor setting.**

How it works:

- Every page has a single URL, for example `/cars/bentley-bentayga-...`. There are no `/en/...` or `/ar/...` pages any more.
- The globe button in the header (and in the mobile menu) switches the language. The page reloads at the **same URL** in Arabic, right to left, with an Arabic typeface. The choice is saved in a cookie (`NEXT_LOCALE`) for a year, so the visitor stays in Arabic on every page.
- Old addresses keep working: `/en/...` and `/ar/...` return a **301** to the clean URL. `/ar/...` also switches that visitor to Arabic.
- A shareable Arabic link is the normal URL plus `?lang=ar` (for example in a WhatsApp message to an Arabic-speaking customer). It switches the language and redirects to the clean URL. `?lang=en` switches back.
- Arabic text comes from Admin → Arabic translations. Anything not translated yet is shown in English (marked `lang="en"` so screen readers pronounce it correctly). The interface itself (menus, buttons, prices, forms) is always fully Arabic.
- Settings → Languages can turn the switch off; everyone then sees English.

How the content gets into Arabic (free):

- Translation runs in the admin's own browser with **Chrome's built-in translator** (Google's on-device model, Chrome 138 or newer on a Windows, Mac or Linux computer). There is no API key, no account and no cost. The first time, Chrome downloads its Arabic model (a few tens of MB) after a click.
- **Existing content:** Admin → Arabic translations → "Translate missing". Cars, car features, car FAQs, brands, car types, pages, reviews and page titles are ticked; blog posts can be ticked too. Keep the tab open until it finishes.
- **New and edited cars:** saving a car in the admin translates that car, its features and FAQs in the background (Settings → Languages → "Translate cars into Arabic automatically"). Other content: click "Translate missing" again after adding it.
- Machine translations are marked as such. When the English text of a field changes, that field is translated again next time. Arabic that an editor typed or corrected in Admin → Arabic translations is never overwritten. The editor screen also has "Translate empty fields" to pre-fill a draft.
- Quality is that of Google Translate: good enough for visitors, not polished copywriting. Because Arabic is never indexed, it has no effect on SEO. Review the most important pages (top cars, About) by hand.
- In a browser without the translator (Firefox, Safari, older Chrome) the admin shows a message and nothing is translated; the site keeps working and shows English where Arabic is missing.

What Google sees:

- Search engines always get the English page. Googlebot does not keep cookies, and on top of that the site recognises crawlers and link-preview bots (Google, Bing, Yandex, Baidu, Apple, WhatsApp, Facebook and others) and ignores the language cookie for them; old `/ar/...` links and `?lang=ar` never set the Arabic cookie for a bot. Each page has one self-referencing canonical, no hreflang, and the sitemap lists one URL per page.
- This removes the duplicate-content problem completely: Google sees each page once.
- Trade-off: Arabic text is **not** indexed by Google, so the site will not rank for Arabic-language searches. Separate Arabic URLs are the only way to rank in Arabic, and the client chose a single URL per page. If Arabic search traffic becomes a goal later, the routing can be switched back to an `/ar` subfolder for translated pages only.

**Cloudflare: never turn on "Cache Everything" (or any HTML caching rule) for this site.** The same URL serves English or Arabic depending on the visitor's cookie, so a cached page would show one visitor's language to everyone. Today Cloudflare reports `cf-cache-status: DYNAMIC` for pages, which is correct; the site also sends `CDN-Cache-Control: no-store` on every page as a safeguard. Images, `/_next/static` files and `/uploads` are still cached normally.

Options that were considered and rejected:

- *Separate `/ar` URLs (the previous rebuild).* Ranks in Arabic, but the client wanted the same pages and addresses for both languages.
- *Drop Arabic entirely.* Loses Arabic-speaking customers in Dubai.
- *Machine-translate everything automatically.* Low-quality Arabic on a luxury brand.
- *Separate domain (`.ae`) or subdomain.* Splits authority, more cost, no benefit at this size.

## 3. Changes made

### Technical SEO

- One URL and one canonical per page; `/en` and `/ar` addresses 301 to it (see section 2). Filtered listings (`/cars?type=suv`) canonicalise to `/cars`; page 2+ is self-canonical with "(2)" in the title; search results (`?q=`) are `noindex`.
- New sitemap: 183 URLs (was 366), 142 image entries, empty brands and categories left out.
- robots.txt blocks `/admin`, `/api/` and filter/sort/search parameters.
- Structured data: `AutoRental` business, `WebSite` with site search, `Product`/`Car` with `Offer` and daily `UnitPriceSpecification` in AED, `BreadcrumbList` (once per page), `FAQPage`, `BlogPosting`, `ItemList`. Prices below AED 10 are never shown or sent to Google.
- Internal links: the footer now links the six largest car types as well as the six largest brands; every car page links its brand, its categories and related cars; the home page links every car type and brand.
- The first car photo on each page loads with high priority (faster Largest Contentful Paint); all other photos are lazy-loaded.
- Redirects moved from code into Admin → Redirects (22 imported, hit counter per rule). Covers `/about-us`, `/services`, the old legal URLs and `/categories/car-with-driver`.
- Page weight in production: home 410 KB (was 1.7 MB), car page about 200 KB (was 800 KB), listing 346 KB (was 950 KB). Images are lazy-loaded and served in modern formats at the right size.
- Fixed time zone (Asia/Dubai) for all dates.

### Public site (UI/UX)

Redesigned as a calm, app-like site on a light grey background with white cards, in the brand's bronze and charcoal:

- **Header**: logo, a pill menu (desktop), language switch, AED/USD switch and a WhatsApp button. On mobile a full-screen menu opens from the bottom.
- **Mobile tab bar**: a floating bar with Home, Cars, Brands, With driver and WhatsApp, like a phone app.
- **Home**: search card (car or brand, type, daily budget), real fleet numbers (cars, brands, lowest daily price), recommended and affordable car rows, "Browse by budget" tiles, how booking works, car types, brands, Google reviews, FAQ and guides.
- **Car list**: search, type chips, one-tap filters (With driver, Under AED 500, 7+ seats), a filter sheet and sorting.
- **Car page**: swipeable gallery (mosaic with "Show all photos" on desktop), key facts, section tabs that follow the scroll, day/week/month prices, a booking card that stays in view on desktop and a booking bar on mobile (price, call, WhatsApp).
- Arabic is fully right to left. Every page was checked at 375 px and 1366 px for overflow and layout, in both languages.

Fonts: Manrope for text, Archivo for headings, IBM Plex Sans Arabic for Arabic.

### Admin (CMS)

New or rebuilt screens:

- **Booking requests**: every form on the site is saved here (name, phone, dates, car, page). Status (New, Contacted, Booked, Closed, Spam), internal notes, one-click WhatsApp reply. New requests show a counter in the menu.
- **Content health**: checks every car, brand, category, article and setting, and links to the fix (missing prices, short descriptions, missing SEO fields, duplicate titles, empty categories, missing business address).
- **Arabic translations** (rebuilt): free automatic translation with Chrome's built-in translator, per item or in bulk, and automatic translation of cars on save.
- **Site settings**: brand name, logos, four brand colours (accent, dark colour for text/tab bar/footer, soft highlight for selected tabs and badges, page background), favicon, share image, address, map link, opening hours, social links, analytics and Search Console codes, Arabic on/off, footer text.
- **Customer reviews**: add and order real Google reviews, optional Arabic text, link a review to the car it mentions.
- **Redirects**: add, edit, pause and see how often each is used.
- **Arabic translations**: English and Arabic side by side for every content type, with progress per type.
- **Page titles**: title and description per main page with a Google preview, character counter, share image and a "hide from Google" switch.
- **Pages**: About, Privacy, Rental terms and Terms of use are now editable built-in pages; custom landing pages keep working.
- **Car editor**: weekly, monthly and chauffeur price fields can be left empty ("not offered"); new "Also show in" field puts a car in extra categories.

## 4. Issue sheet

| # | Item | Status |
|---|---|---|
| 1 | 404 when an article is published | Fixed. Article pages are rendered on demand and refreshed the moment an article is saved. |
| 2 | About, contact, privacy content | Done. New About, Contact, Privacy, Rental terms and Terms of use pages, editable in Admin → Pages. Legal text should be reviewed by the client (see section 6). |
| 3 | Remove sitemap from footer | Done. |
| 4 | Correct the footer description | Done, and editable in Settings → Footer. |
| 5 | Links on "Rent Cars by Brand" and "Car Rental Directory" | Fixed. Both pointed to `/en/cars`. The footer now has "Cars by brand" → `/brands`, "Cars by type" → `/categories`, "Car with driver" → `/car-with-driver`, plus the six biggest brands. |
| 6 | Set the reviews | Done. The four Google reviews are in Admin → Customer reviews and shown on the home page. |
| 7 | Car prices | Fixed. Placeholder prices (AED 0/1) are never shown, and `npm run db:fix` clears them from the database (50 on the current copy). Prices are shown consistently per day/week/month, AED/USD at the fixed peg. Remaining price warnings are listed in Content health. |
| 8 | Cars in category Coupe | Done. Coupe shows the three real coupes (Dodge Challenger, Audi R8 V10 Performance, Porsche 911 Carrera S) via "Also show in". Two cars that were wrongly in Coupe were moved: the "BMW M4 Competition" listing (its photos show an X5) to Luxury SUV, and the BMW 430i (a convertible) to Convertible. |
| 9 | en/ar multilingual management | Done, see section 2. Same pages and URLs in both languages, with a language switch. |

## 5. Deploy steps

Run on the server in the project folder, in this order. Back up the database first.

**Run every step as the site user, not as root** (`su - luxuscarrental`, then `cd htdocs/luxuscarrental.com`). The app runs as that user: files that root creates during `npm install` or `npm run build` cannot be read by it, and every page that reads the database then fails with "Permission denied" on `libquery_engine-…so.node`. If something was run as root, give the files back before restarting:
```
chown -R luxuscarrental:luxuscarrental /home/luxuscarrental/htdocs/luxuscarrental.com
```

1. Pull the code and install (if `git pull` refuses because `next-env.d.ts` or `package-lock.json` changed on the server, those are generated files: run `git checkout -- next-env.d.ts package-lock.json` and pull again). Use `npm ci` on the server; only if it stops with "package.json and package-lock.json … are in sync" (the server's npm is older than the one that wrote the lock file) use `npm install --no-audit --no-fund` instead:
   ```
   git pull --ff-only
   npm ci
   ```
2. Make sure `.env` has `NEXT_PUBLIC_APP_URL=https://luxuscarrental.com` (no trailing slash). The sitemap, canonicals and robots.txt use it.
3. Database migration. **Run this before the build**: the build reads the database, so it fails while the new columns are missing.
   1. Back up the database:
      ```
      export $(grep '^DATABASE_URL=' .env | xargs)
      pg_dump "${DATABASE_URL%%\?*}" -Fc -f ~/luxus-before-migrate-$(date +%F-%H%M).dump
      ```
   2. See where the database stands: `npx prisma migrate status`.
      - "Database schema is up to date" or "Following migrations have not yet been applied" with only the two new ones listed: run `npx prisma migrate deploy` and go to step 4.
      - "The current database is not managed by Prisma Migrate" (the live database was created with `db push`): continue with 3.3.
   3. Read-only check that the database is exactly what the old code used. It must print `-- This is an empty migration.`; if it prints anything else, stop and send the output to the developer:
      ```
      git show e32d12d:prisma/schema.prisma > /tmp/original-schema.prisma
      npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel /tmp/original-schema.prisma --script
      ```
   4. Mark the 18 migrations the database already has as applied, then apply the two new ones (`20261214120000_cms_i18n_redirects_leads`, `20261215100000_car_feature_translations`):
      ```
      for m in $(ls prisma/migrations | grep -v 20261214120000 | grep -v 20261215100000 | grep -v toml); do npx prisma migrate resolve --applied "$m"; done
      npx prisma migrate deploy
      npx prisma migrate status
      ```
      The last command must say "Database schema is up to date!". (This exact sequence was rehearsed on a copy of the old schema.)
4. Content and data fixes (all safe to run more than once, and they never overwrite what an editor has changed):
   ```
   npm run db:seed:cms
   npm run db:fix
   ```
   `db:seed:cms` creates the built-in pages, imports redirects and reviews and fills missing page titles. `db:fix` runs the Coupe reassignment, footer text, placeholder-price cleanup and Arabic car-type names.
5. Build and restart:
   ```
   npm run build && pm2 restart luxus-car-rental
   ```
   Only restart after the build succeeds. A failed build has already removed the previous build, so the site stays down until a build passes: fix the error and build again (or check out the previous commit and build that).
6. Purge the Cloudflare cache.
7. After deploy, check: `/`, `/en/cars` and `/ar/cars` (both must 301 to `/cars`), the globe button (same URL, page turns Arabic), `/sitemap.xml`, `/robots.txt`, one car page, and send one test booking request (then delete it in Admin → Booking requests).
8. Confirm Cloudflare is **not** caching HTML (no "Cache Everything" page rule or cache rule for pages); see section 2.
9. Translate the existing content: open Admin → Arabic translations in Chrome on a computer and click "Translate missing" (see section 2). Then switch the site to العربية and look at a few car pages.
10. In Google Search Console: submit the new sitemap. The old `/en/...` and `/ar/...` URLs 301 to the clean addresses and drop out on their own over a few weeks.

## 6. Needs the client

The code does not invent business facts. These need real information from the client:

- **Business address, map link and coordinates** (Settings → Business). Without them Google cannot connect the site to the Google Business Profile. This is the only "Fix first" item left in Content health.
- **Search Console**: confirm the property is verified (DNS or the code in Settings → SEO) and submit the sitemap.
- **Chauffeur prices**: 18 cars have a chauffeur price but the "With driver" switch off. The site now treats a real chauffeur price as "available with driver" (20 cars on /car-with-driver; the old site showed 2). Please confirm, or clear the price on cars that are not offered with a driver.
- **Prices that look inconsistent**: 3 cars cost more per month than renting the same car week by week, and 1 car's weekly price is more than 7 daily rentals (listed in Content health).
- **Arabic translations**: run "Translate missing" once after deploy (free, in Chrome), then have an Arabic speaker check the top car pages and correct anything in Admin → Arabic translations.
- **Legal pages**: the Privacy, Rental terms and Terms of use texts were written from the site's actual behaviour (forms, WhatsApp, cookies). Have them reviewed before relying on them.
- **Data errors seen in the fleet**: the Lamborghini Huracán Evo Spyder lists a "5.2L V12" engine (the Huracán is a V10), and its main photo looks like a different body style; its URL has a typo (`huracn`). Fix the slug in the car editor, then add a redirect from the old URL.
- **"BMW M4 Competition" listing**: the photos show a BMW X5. Correct the name, model and slug (then add a redirect from the old URL).
- **Photos**: 2 cars have fewer than 3 photos.
