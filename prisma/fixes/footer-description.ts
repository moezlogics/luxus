/**
 * Sheet item 4: "Correct the description in the footer".
 *
 * The live footer said the company "serves customers across select cities
 * worldwide". If the stored footer text is empty or is that old text, replace
 * it with the corrected default from lib/settings.ts. A description an editor
 * has already rewritten is left alone.
 *
 *   npx tsx prisma/fixes/footer-description.ts
 */
import { PrismaClient } from "@prisma/client";
import { SETTING_DEFAULTS } from "../../lib/settings";

const prisma = new PrismaClient();
const OLD = /select cities worldwide|find the best deals on budget/i;

async function main() {
  for (const key of ["FOOTER_DESCRIPTION_EN", "FOOTER_DESCRIPTION_AR"] as const) {
    const row = await prisma.keyValuePair.findUnique({ where: { key } });
    const current = row?.value?.trim() ?? "";
    if (current && !OLD.test(current)) {
      console.log(`keep ${key}: edited by an admin`);
      continue;
    }
    await prisma.keyValuePair.upsert({
      where: { key },
      create: { key, value: SETTING_DEFAULTS[key] },
      update: { value: SETTING_DEFAULTS[key], deletedAt: null },
    });
    console.log(`set  ${key}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
