/**
 * Car names in the admin are inconsistent: sometimes the model repeats the
 * name ("BMW X5" / "X5"), sometimes it holds the variant ("Lamborghini
 * Huracán Evo Spyder" / "Evo Spyder Red wine"), sometimes the name is just the
 * make ("Mercedes Benz" / "AMG G 63"). The old site printed `brand + model`,
 * which produced headings like "Lamborghini  Evo Spyder Red wine".
 *
 * The display name is the car name plus any model words it does not already
 * contain.
 */
export function carDisplayName(car: { name: string; model?: string | null }): string {
  const name = squash(car.name);
  const model = squash(car.model || "");
  if (!model) return name;
  const have = new Set(name.toLowerCase().split(" ").map(normalizeWord));
  const extra = model.split(" ").filter((w) => !have.has(normalizeWord(w.toLowerCase())));
  return squash(`${name} ${extra.join(" ")}`);
}

function squash(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

function normalizeWord(w: string) {
  // "Huracán" and "Huracan" are the same word
  return w.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
}

export const TRANSMISSION_LABEL = { AUTOMATIC: "automatic", MANUAL: "manual" } as const;
export const FUEL_LABEL = { PETROL: "petrol", DIESEL: "diesel", HYBRID: "hybrid", ELECTRIC: "electric" } as const;
