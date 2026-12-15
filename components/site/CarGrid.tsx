import type { CarCardData } from "@/lib/queries/catalog";
import { cn } from "@/lib/utils";
import { CarCard } from "./CarCard";

export function CarGrid({
  cars,
  linker,
  chauffeur,
  className,
}: {
  cars: CarCardData[];
  linker: (car: CarCardData) => string | null;
  chauffeur?: boolean;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4", className)}>
      {cars.map((car, i) => (
        <li key={car.id}>
          <CarCard car={car} whatsapp={linker(car)} priority={i < 2} chauffeur={chauffeur} />
        </li>
      ))}
    </ul>
  );
}
