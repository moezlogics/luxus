export function digitsOnly(phone: string | null | undefined): string {
  return (phone || "").replace(/[^0-9]/g, "");
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  const d = digitsOnly(phone);
  if (!d) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string | null | undefined): string | null {
  const d = digitsOnly(phone);
  return d ? `tel:+${d}` : null;
}

/** "+971585086598" -> "+971 58 508 6598" for UAE numbers, otherwise as entered. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const d = digitsOnly(phone);
  if (d.startsWith("971") && d.length === 12) {
    return `+971 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  }
  return phone.trim();
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "").replace(/\(\s*\)/g, "").trim();
}
