/**
 * Arabic names for the car types, so the Arabic site's menus, chips and
 * breadcrumbs read in Arabic. Only fills a name that is still empty; a name
 * an editor has already set in Admin → Arabic translations is kept.
 *
 * The category pages themselves stay English-canonical until their
 * description is translated too (see INDEX_FIELDS in lib/i18n-content.ts).
 *
 *   npx tsx prisma/fixes/arabic-category-names.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const NAMES: Record<string, string> = {
  "car-with-driver": "سيارة مع سائق",
  coupe: "كوبيه",
  economy: "سيارات اقتصادية",
  "sports-car": "سيارات رياضية",
  "luxury-suv": "سيارات دفع رباعي فاخرة",
  "super-cars": "سيارات سوبر",
  van: "فان",
  luxury: "سيارات فاخرة",
  sedan: "سيدان",
  convertible: "سيارات مكشوفة",
  suv: "سيارات دفع رباعي",
};

async function main() {
  for (const [slug, name] of Object.entries(NAMES)) {
    const cat = await prisma.carCategory.findFirst({ where: { slug }, select: { id: true, translations: true } });
    if (!cat) {
      console.log(`skip ${slug}: not found`);
      continue;
    }
    const t = (cat.translations && typeof cat.translations === "object" ? cat.translations : {}) as Record<string, any>;
    const ar = (t.ar && typeof t.ar === "object" ? t.ar : {}) as Record<string, unknown>;
    if (typeof ar.name === "string" && ar.name.trim()) {
      console.log(`keep ${slug}: already "${ar.name}"`);
      continue;
    }
    await prisma.carCategory.update({ where: { id: cat.id }, data: { translations: { ...t, ar: { ...ar, name } } } });
    console.log(`set  ${slug}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
