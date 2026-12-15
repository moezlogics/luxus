import { z } from "zod";

function cleanPath(v: string) {
  let p = v.trim().replace(/^https?:\/\/(www\.)?luxuscarrental\.com/i, "");
  if (!/^https?:\/\//i.test(p) && !p.startsWith("/")) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

export const RedirectSchema = z
  .object({
    source: z
      .string()
      .min(2)
      .max(500)
      .transform(cleanPath)
      .refine((v) => v.startsWith("/") && !/^\/(api|admin|_next)(\/|$)/.test(v), "Source must be a path on this site (not /admin or /api)")
      .transform((v) => v.replace(/^\/(en|ar)(?=\/|$)/, "") || "/"),
    destination: z.string().min(1).max(500).transform(cleanPath),
    permanent: z.boolean().default(true),
    isActive: z.boolean().default(true),
    note: z.string().max(300).optional().nullable(),
  })
  .refine((v) => v.source !== v.destination, { message: "Source and destination are the same", path: ["destination"] });
