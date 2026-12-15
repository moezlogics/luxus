import { CarStatus } from "@prisma/client";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { handleError, ok } from "@/lib/api-helpers";
import { priceIssues } from "@/lib/pricing";
import { carDisplayName } from "@/lib/car";
import { plainText } from "@/lib/seo";

type Issue = {
  severity: "high" | "medium" | "low";
  area: string;
  item: string;
  problem: string;
  fix: string;
  editUrl?: string;
};

/**
 * Content health report for /admin/audit: the things that hurt SEO or show
 * wrong information on the site, each with a link to fix it.
 */
export const GET = withAdmin(async () => {
  try {
    const issues: Issue[] = [];

    const cars = await prisma.car.findMany({
      where: { deletedAt: null, status: CarStatus.ACTIVE },
      include: {
        images: { where: { deletedAt: null }, select: { url: true, altText: true } },
        category: { select: { name: true } },
      },
    });

    const titles = new Map<string, string[]>();
    for (const car of cars) {
      const name = carDisplayName(car);
      const editUrl = `/admin/cars/edit/${car.id}`;
      for (const p of priceIssues(car)) {
        issues.push({ severity: p.includes("placeholder") || p.includes("missing") ? "high" : "medium", area: "Prices", item: name, problem: p, fix: "Enter the real price, or leave the field empty if this period is not offered.", editUrl });
      }
      if (!car.images.length) issues.push({ severity: "high", area: "Cars", item: name, problem: "No photos", fix: "Upload at least 3 photos.", editUrl });
      else if (car.images.length < 3) issues.push({ severity: "low", area: "Cars", item: name, problem: `Only ${car.images.length} photo(s)`, fix: "Listings with 5+ photos convert better.", editUrl });
      if (!car.seo_title) issues.push({ severity: "medium", area: "SEO", item: name, problem: "No SEO title", fix: "Add a unique title (50–60 characters).", editUrl });
      else if (car.seo_title.length > 65) issues.push({ severity: "low", area: "SEO", item: name, problem: `SEO title is ${car.seo_title.length} characters`, fix: "Google cuts titles around 60 characters.", editUrl });
      if (!car.seo_description) issues.push({ severity: "medium", area: "SEO", item: name, problem: "No meta description", fix: "Add a 140–155 character description.", editUrl });
      if (plainText(car.description, 10000).length < 300) issues.push({ severity: "medium", area: "Content", item: name, problem: "Description is very short", fix: "Write at least 150 words about the car, prices and delivery.", editUrl });
      if (/huracn/i.test(car.slug)) issues.push({ severity: "low", area: "SEO", item: name, problem: `URL has a typo: /cars/${car.slug}`, fix: "Change the slug, then add a redirect from the old URL in Redirects.", editUrl });
      if (car.name !== car.name.trim() || car.model !== car.model.trim() || /\s{2,}/.test(car.name + car.model)) issues.push({ severity: "low", area: "Cars", item: name, problem: "Name or model has extra spaces", fix: "Remove leading/trailing spaces.", editUrl });
      if (car.hasChauffeur && !(Number(car.chauffeurDailyPrice) >= 10)) issues.push({ severity: "medium", area: "Prices", item: name, problem: "Marked 'with driver' but no chauffeur price", fix: "Add the chauffeur price or untick 'With driver'.", editUrl });
      if (!car.hasChauffeur && Number(car.chauffeurDailyPrice) >= 10) issues.push({ severity: "low", area: "Prices", item: name, problem: "Has a chauffeur price but 'With driver' is off", fix: "The site lists it under Car with driver because a price is set. Clear the price if the car is not offered with a driver.", editUrl });
      const t = (car.seo_title || "").toLowerCase();
      if (t) titles.set(t, [...(titles.get(t) || []), name]);
    }
    for (const [title, names] of titles) {
      if (names.length > 1) issues.push({ severity: "medium", area: "SEO", item: names.join(", "), problem: `Duplicate SEO title "${title}"`, fix: "Each car needs its own title (add colour or year)." });
    }

    const brands = await prisma.carBrand.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { cars: { where: { deletedAt: null, status: CarStatus.ACTIVE } } } } },
    });
    for (const b of brands) {
      if (b._count.cars === 0) issues.push({ severity: "medium", area: "Brands", item: b.name, problem: "Brand has no active cars", fix: "It is hidden from the site. Delete it if it is not a real brand (e.g. 'Sedan', 'Convertible').", editUrl: "/admin/brands" });
      if (!b.logoUrl && b._count.cars > 0) issues.push({ severity: "low", area: "Brands", item: b.name, problem: "No logo", fix: "Upload the brand logo.", editUrl: "/admin/brands" });
    }

    const categories = await prisma.carCategory.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { cars: { where: { deletedAt: null, status: CarStatus.ACTIVE } }, extraCars: { where: { deletedAt: null, status: CarStatus.ACTIVE } } } } },
    });
    for (const c of categories) {
      const n = c._count.cars + c._count.extraCars;
      if (n === 0) issues.push({ severity: "medium", area: "Categories", item: c.name, problem: "Category has no cars", fix: "Assign cars to it (Cars → edit → Also show in) or deactivate it.", editUrl: "/admin/categories" });
      else if (n < 3) issues.push({ severity: "low", area: "Categories", item: c.name, problem: `Only ${n} car(s)`, fix: "Thin category pages rank poorly. Add more cars via 'Also show in'.", editUrl: "/admin/categories" });
    }

    const blogs = await prisma.blog.findMany({ where: { draft: false }, select: { id: true, title: true, slug: true, seo_title: true, seo_description: true, cover: true } });
    for (const b of blogs) {
      const editUrl = `/admin/blog/${b.slug}`;
      if (!b.seo_description) issues.push({ severity: "low", area: "Blog", item: b.title, problem: "No meta description", fix: "Add a 140–155 character summary.", editUrl });
      if (!b.cover) issues.push({ severity: "low", area: "Blog", item: b.title, problem: "No cover image", fix: "Add a cover image (used when shared).", editUrl });
    }

    const settings = await prisma.keyValuePair.findMany({ where: { key: { in: ["ADDRESS_EN", "GEO_LAT", "MAP_URL", "GA_ID", "GSC_VERIFICATION"] } } });
    const has = (k: string) => settings.some((s) => s.key === k && s.value.trim());
    if (!has("ADDRESS_EN")) issues.push({ severity: "high", area: "Local SEO", item: "Business address", problem: "No address set", fix: "Add the address exactly as on your Google Business Profile.", editUrl: "/admin/settings?tab=business" });
    if (!has("MAP_URL")) issues.push({ severity: "medium", area: "Local SEO", item: "Google Maps link", problem: "No Google Business Profile link", fix: "Paste your Google Maps business link.", editUrl: "/admin/settings?tab=business" });
    if (!has("GEO_LAT")) issues.push({ severity: "low", area: "Local SEO", item: "Coordinates", problem: "No latitude/longitude", fix: "Add them so Google can place you on the map.", editUrl: "/admin/settings?tab=business" });
    if (!has("GSC_VERIFICATION")) issues.push({ severity: "low", area: "SEO", item: "Search Console", problem: "Verification code not set", fix: "Not needed if you verified via DNS. Otherwise paste the meta tag code.", editUrl: "/admin/settings?tab=seo" });

    const order = { high: 0, medium: 1, low: 2 };
    issues.sort((a, b) => order[a.severity] - order[b.severity] || a.area.localeCompare(b.area));
    return ok({
      issues,
      counts: {
        high: issues.filter((i) => i.severity === "high").length,
        medium: issues.filter((i) => i.severity === "medium").length,
        low: issues.filter((i) => i.severity === "low").length,
      },
    });
  } catch (e) {
    return handleError(e, "run the content audit");
  }
});
