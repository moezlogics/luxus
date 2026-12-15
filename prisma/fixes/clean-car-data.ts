/**
 * Sheet item 7: "Fix all car prices".
 *
 * The old admin stored 1 (or 0) when a weekly, monthly or chauffeur price was
 * not offered, and the old site printed "AED 1". The new site already treats
 * anything under MIN_REAL_PRICE as "not offered"; this script makes the data
 * say the same thing by setting those optional prices to NULL. Real prices and
 * the required daily price are never touched. It also trims stray spaces in
 * car names and models, and in brand and category names (slugs are not changed).
 *
 * Safe to run more than once.
 *   npx tsx prisma/fixes/clean-car-data.ts
 */
import { PrismaClient } from "@prisma/client";
import { MIN_REAL_PRICE } from "../../lib/pricing";

const prisma = new PrismaClient();

async function main() {
  for (const field of ["baseWeeklyPrice", "baseMonthlyPrice", "chauffeurDailyPrice"] as const) {
    const { count } = await prisma.car.updateMany({
      where: { [field]: { lt: MIN_REAL_PRICE } },
      data: { [field]: null },
    });
    console.log(`${field}: cleared ${count} placeholder value(s)`);
  }

  const cars = await prisma.car.findMany({ select: { id: true, name: true, model: true } });
  let trimmed = 0;
  for (const c of cars) {
    const name = c.name.replace(/\s+/g, " ").trim();
    const model = c.model.replace(/\s+/g, " ").trim();
    if (name !== c.name || model !== c.model) {
      await prisma.car.update({ where: { id: c.id }, data: { name, model } });
      trimmed++;
    }
  }
  console.log(`names/models: trimmed ${trimmed}`);

  let labels = 0;
  for (const b of await prisma.carBrand.findMany({ select: { id: true, name: true } })) {
    const name = b.name.replace(/\s+/g, " ").trim();
    if (name !== b.name) {
      await prisma.carBrand.update({ where: { id: b.id }, data: { name } });
      labels++;
    }
  }
  for (const c of await prisma.carCategory.findMany({ select: { id: true, name: true } })) {
    const name = c.name.replace(/\s+/g, " ").trim();
    if (name !== c.name) {
      await prisma.carCategory.update({ where: { id: c.id }, data: { name } });
      labels++;
    }
  }
  console.log(`brand/category names: trimmed ${labels}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
