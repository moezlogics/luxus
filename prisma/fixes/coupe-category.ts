/**
 * Sheet item 8: "Set the cars in category Coupe".
 *
 * Checked against each car's own photos (December 2026):
 * - BMW X5 (slug bmw-m4-competition-2024-1) is an SUV, filed under Coupe.
 * - BMW 430i is the soft-top convertible, filed under Coupe.
 * - Dodge Challenger, Audi R8 V10 Performance and Porsche 911 Carrera S are
 *   fixed-roof coupes filed only under Sports car.
 *
 * The coupes keep "Sports car" as their main type and are additionally listed
 * under Coupe (extra categories), so neither page loses cars.
 *
 * Idempotent: safe to run more than once. Run with
 *   npx tsx prisma/fixes/coupe-category.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MOVE: { car: string; to: string }[] = [
  { car: "bmw-m4-competition-2024-1", to: "luxury-suv" },
  { car: "bmw-430i-430i-2022", to: "convertible" },
];
const ALSO_COUPE = ["dodge-challenger-challenger-2023", "audi-r8-v10-performance-2024", "porsche-carrera-s-911-2024"];

async function main() {
  const coupe = await prisma.carCategory.findUnique({ where: { slug: "coupe" } });
  if (!coupe) throw new Error("Category 'coupe' not found");

  for (const { car, to } of MOVE) {
    const [c, cat] = await Promise.all([
      prisma.car.findUnique({ where: { slug: car }, select: { id: true, categoryId: true } }),
      prisma.carCategory.findUnique({ where: { slug: to }, select: { id: true } }),
    ]);
    if (!c || !cat) {
      console.log(`skip ${car}: ${!c ? "car" : "category"} not found`);
      continue;
    }
    if (c.categoryId === cat.id) {
      console.log(`ok   ${car} already in ${to}`);
      continue;
    }
    await prisma.car.update({ where: { id: c.id }, data: { categoryId: cat.id } });
    console.log(`move ${car} -> ${to}`);
  }

  for (const slug of ALSO_COUPE) {
    const c = await prisma.car.findUnique({ where: { slug }, select: { id: true, extraCategories: { select: { id: true } } } });
    if (!c) {
      console.log(`skip ${slug}: not found`);
      continue;
    }
    if (c.extraCategories.some((x) => x.id === coupe.id)) {
      console.log(`ok   ${slug} already listed in coupe`);
      continue;
    }
    await prisma.car.update({ where: { id: c.id }, data: { extraCategories: { connect: { id: coupe.id } } } });
    console.log(`add  ${slug} -> also coupe`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
