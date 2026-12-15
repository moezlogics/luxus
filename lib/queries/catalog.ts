import "server-only";
import { unstable_cache } from "next/cache";
import { CarStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { carPrices, num, MIN_REAL_PRICE } from "@/lib/pricing";
import { carDisplayName } from "@/lib/car";

const ACTIVE_CAR: Prisma.CarWhereInput = { status: CarStatus.ACTIVE, deletedAt: null };

/** Offered with a driver: the toggle is on or a real chauffeur price is set. */
export const WITH_DRIVER: Prisma.CarWhereInput = {
  OR: [{ hasChauffeur: true }, { chauffeurDailyPrice: { gte: MIN_REAL_PRICE } }],
};

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  model: true,
  year: true,
  seats: true,
  doors: true,
  bags: true,
  transmission: true,
  fuelType: true,
  hasChauffeur: true,
  recommended: true,
  affordable: true,
  baseDailyPrice: true,
  baseWeeklyPrice: true,
  baseMonthlyPrice: true,
  chauffeurDailyPrice: true,
  createdAt: true,
  brand: { select: { name: true, slug: true, logoUrl: true } },
  category: { select: { name: true, slug: true, translations: true } },
  images: {
    where: { deletedAt: null },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
    take: 1,
    select: { url: true, altText: true },
  },
} satisfies Prisma.CarSelect;

type CardRow = Prisma.CarGetPayload<{ select: typeof cardSelect }>;

export type CarCardData = {
  id: string;
  slug: string;
  title: string;
  year: number;
  seats: number;
  doors: number;
  bags: number;
  transmission: string;
  fuelType: string;
  hasChauffeur: boolean;
  brand: { name: string; slug: string; logoUrl: string | null };
  category: { name: string; slug: string; translations: unknown };
  image: string | null;
  imageAlt: string | null;
  prices: ReturnType<typeof carPrices>;
};

function toCard(c: CardRow): CarCardData {
  return {
    id: c.id,
    slug: c.slug,
    title: carDisplayName(c),
    year: c.year,
    seats: c.seats,
    doors: c.doors,
    bags: c.bags,
    transmission: c.transmission,
    fuelType: c.fuelType,
    hasChauffeur: c.hasChauffeur || carPrices(c).chauffeur !== null,
    brand: c.brand,
    category: c.category,
    image: c.images[0]?.url ?? null,
    imageAlt: c.images[0]?.altText ?? null,
    prices: carPrices(c),
  };
}

export type CarSort = "recommended" | "price-asc" | "price-desc" | "newest";

export type CarFilters = {
  q?: string;
  brand?: string;
  type?: string;
  driver?: boolean;
  seats?: number;
  maxPrice?: number;
  sort?: CarSort;
  page?: number;
  perPage?: number;
};

function filtersToWhere(f: CarFilters): Prisma.CarWhereInput {
  const and: Prisma.CarWhereInput[] = [ACTIVE_CAR];
  if (f.q) {
    const words = f.q.trim().split(/\s+/).filter(Boolean).slice(0, 5);
    for (const w of words) {
      and.push({
        OR: [
          { name: { contains: w, mode: "insensitive" } },
          { model: { contains: w, mode: "insensitive" } },
          { brand: { name: { contains: w, mode: "insensitive" } } },
          { category: { name: { contains: w, mode: "insensitive" } } },
        ],
      });
    }
  }
  if (f.brand) and.push({ brand: { slug: f.brand } });
  if (f.type) and.push({ OR: [{ category: { slug: f.type } }, { extraCategories: { some: { slug: f.type } } }] });
  if (f.driver) and.push(WITH_DRIVER);
  if (f.seats) and.push({ seats: { gte: f.seats } });
  if (f.maxPrice) and.push({ baseDailyPrice: { lte: f.maxPrice, gte: MIN_REAL_PRICE } });
  return { AND: and };
}

function sortToOrder(sort: CarSort | undefined): Prisma.CarOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ baseDailyPrice: "asc" }];
    case "price-desc":
      return [{ baseDailyPrice: "desc" }];
    case "newest":
      return [{ year: "desc" }, { createdAt: "desc" }];
    default:
      return [{ recommended: "desc" }, { baseDailyPrice: "desc" }];
  }
}

export const listCars = unstable_cache(
  async (filters: CarFilters) => {
    const perPage = Math.min(Math.max(filters.perPage ?? 24, 1), 60);
    const page = Math.max(filters.page ?? 1, 1);
    const where = filtersToWhere(filters);
    const [rows, total] = await Promise.all([
      prisma.car.findMany({
        where,
        select: cardSelect,
        orderBy: sortToOrder(filters.sort),
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.car.count({ where }),
    ]);
    return { cars: rows.map(toCard), total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
  },
  ["list-cars-v3"],
  { tags: [TAGS.cars, TAGS.brands, TAGS.categories], revalidate: 3600 },
);

/** Daily budgets offered on the homepage; each is a valid /cars?maxPrice value. */
const BUDGET_BANDS = [500, 1000, 2000, 5000] as const;

export const getHomeCars = unstable_cache(
  async () => {
    const priced = { ...ACTIVE_CAR, baseDailyPrice: { gte: MIN_REAL_PRICE } };
    const [recommended, affordable, chauffeur, cheapest, ...bandCounts] = await Promise.all([
      prisma.car.findMany({
        where: { ...ACTIVE_CAR, recommended: true },
        select: cardSelect,
        orderBy: { baseDailyPrice: "desc" },
        take: 12,
      }),
      prisma.car.findMany({
        where: { ...ACTIVE_CAR, baseDailyPrice: { gte: MIN_REAL_PRICE } },
        select: cardSelect,
        orderBy: [{ affordable: "desc" }, { baseDailyPrice: "asc" }],
        take: 12,
      }),
      prisma.car.count({ where: { AND: [ACTIVE_CAR, WITH_DRIVER] } }),
      prisma.car.aggregate({ where: priced, _min: { baseDailyPrice: true } }),
      ...BUDGET_BANDS.map((max) => prisma.car.count({ where: { ...priced, baseDailyPrice: { gte: MIN_REAL_PRICE, lte: max } } })),
    ]);
    return {
      recommended: recommended.map(toCard),
      affordable: affordable.map(toCard),
      chauffeurCount: chauffeur,
      /** Lowest real daily price in the fleet (AED). */
      fromDaily: cheapest._min.baseDailyPrice ? Number(cheapest._min.baseDailyPrice) : null,
      /** Cars at or under each budget, for the "what do you want to spend" links. */
      budgets: BUDGET_BANDS.map((max, i) => ({ max, count: bandCounts[i] })).filter((b) => b.count > 0),
    };
  },
  ["home-cars-v4"],
  { tags: [TAGS.cars], revalidate: 3600 },
);

export const getCarBySlug = unstable_cache(
  async (slug: string) => {
    const car = await prisma.car.findFirst({
      where: { ...ACTIVE_CAR, slug },
      include: {
        brand: true,
        category: true,
        extraCategories: { where: { deletedAt: null, isActive: true }, select: { name: true, slug: true, translations: true } },
        images: { where: { deletedAt: null }, orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
        carFeatures: { orderBy: { createdAt: "asc" } },
        carFaqs: { orderBy: { createdAt: "asc" } },
        rentalTerms: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!car) return null;
    return {
      ...car,
      title: carDisplayName(car),
      prices: carPrices(car),
      mileageLimit: num(car.mileageLimit),
      additionalMileage: num(car.additionalMileage),
    };
  },
  ["car-by-slug-v2"],
  { tags: [TAGS.cars], revalidate: 3600 },
);

export type CarDetail = NonNullable<Awaited<ReturnType<typeof getCarBySlug>>>;

export const getRelatedCars = unstable_cache(
  async (carId: string, categoryId: string, brandId: string) => {
    const rows = await prisma.car.findMany({
      where: { ...ACTIVE_CAR, id: { not: carId }, OR: [{ categoryId }, { brandId }] },
      select: { ...cardSelect, categoryId: true },
      orderBy: [{ recommended: "desc" }, { baseDailyPrice: "desc" }],
      take: 12,
    });
    // Same category first, then same brand
    rows.sort((a, b) => Number(b.categoryId === categoryId) - Number(a.categoryId === categoryId));
    return rows.slice(0, 8).map(toCard);
  },
  ["related-cars-v2"],
  { tags: [TAGS.cars], revalidate: 3600 },
);

export const getBrandsWithCounts = unstable_cache(
  async () => {
    const brands = await prisma.carBrand.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { name: "asc" },
      include: { _count: { select: { cars: { where: ACTIVE_CAR } } } },
    });
    return brands
      .map((b) => ({ ...b, carCount: b._count.cars }))
      .filter((b) => b.carCount > 0);
  },
  ["brands-with-counts-v2"],
  { tags: [TAGS.brands, TAGS.cars], revalidate: 3600 },
);

export const getBrandBySlug = unstable_cache(
  async (slug: string) => prisma.carBrand.findFirst({ where: { slug, deletedAt: null, isActive: true } }),
  ["brand-by-slug-v2"],
  { tags: [TAGS.brands], revalidate: 3600 },
);

/** The best car of a type, for the type's cover photo. */
const coverCar = {
  where: ACTIVE_CAR,
  take: 1,
  orderBy: [{ recommended: "desc" as const }, { baseDailyPrice: "desc" as const }],
  select: {
    images: {
      where: { deletedAt: null },
      orderBy: [{ isPrimary: "desc" as const }, { displayOrder: "asc" as const }],
      take: 1,
      select: { url: true },
    },
  },
};

export const getCategoriesWithCounts = unstable_cache(
  async () => {
    const cats = await prisma.carCategory.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { cars: { where: ACTIVE_CAR }, extraCars: { where: ACTIVE_CAR } } },
        cars: coverCar,
        extraCars: coverCar,
      },
    });
    return cats
      .map(({ cars, extraCars, _count, ...c }) => ({
        ...c,
        carCount: _count.cars + _count.extraCars,
        // A type listed only through "Also show in" (e.g. Coupe) takes its
        // photo from one of those cars.
        cover: c.iconUrl || cars[0]?.images[0]?.url || extraCars[0]?.images[0]?.url || null,
      }))
      .filter((c) => c.carCount > 0);
  },
  ["categories-with-counts-v3"],
  { tags: [TAGS.categories, TAGS.cars], revalidate: 3600 },
);

export const getCategoryBySlug = unstable_cache(
  async (slug: string) => prisma.carCategory.findFirst({ where: { slug, deletedAt: null, isActive: true } }),
  ["category-by-slug-v2"],
  { tags: [TAGS.categories], revalidate: 3600 },
);

export const getAllCarSlugs = unstable_cache(
  async () =>
    prisma.car.findMany({
      where: ACTIVE_CAR,
      select: { slug: true, updatedAt: true, translations: true, images: { where: { deletedAt: null }, take: 1, orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }], select: { url: true } } },
    }),
  ["all-car-slugs-v2"],
  { tags: [TAGS.cars], revalidate: 3600 },
);
