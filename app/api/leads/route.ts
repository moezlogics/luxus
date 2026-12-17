import { NextRequest } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok } from "@/lib/api-helpers";

const LeadSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(24)
    .regex(/^[+0-9 ()-]+$/, "Use digits only"),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  carId: z.string().max(40).optional().or(z.literal("")),
  pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  withDriver: z.boolean().optional(),
  source: z.enum(["contact", "car", "chauffeur"]).default("contact"),
  pageUrl: z.string().max(300).optional(),
  locale: z.enum(["en", "ar"]).default("en"),
  // Honeypot: real visitors never fill this hidden field.
  company: z.string().max(500).optional(),
});

// Per-process limiter: 5 submissions per IP per 10 minutes.
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > 5;
}

export async function POST(req: NextRequest) {
  try {
    const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const ipHash = ip ? createHash("sha256").update(ip + (process.env.JWT_SECRET || "")).digest("hex").slice(0, 32) : null;
    if (ipHash && limited(ipHash)) return fail(429, "RATE_LIMITED", "Too many requests. Please call or WhatsApp us.");

    const raw = await req.json();
    // A filled spam trap gets the normal "thanks" before any check, so bots learn nothing.
    if (raw && typeof raw === "object" && (raw as { company?: unknown }).company) return ok({ id: "ignored" }, "Thanks", 201);
    const body = LeadSchema.parse(raw);

    if (body.pickupDate && body.returnDate && body.returnDate < body.pickupDate) {
      return fail(400, "VALIDATION_ERROR", "Return date must be after pick-up date");
    }

    let carId: string | null = null;
    if (body.carId) {
      const car = await prisma.car.findFirst({ where: { id: body.carId, deletedAt: null }, select: { id: true } });
      carId = car?.id ?? null;
    }

    const lead = await prisma.lead.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email || null,
        message: body.message || null,
        carId,
        pickupDate: body.pickupDate ? new Date(body.pickupDate) : null,
        returnDate: body.returnDate ? new Date(body.returnDate) : null,
        withDriver: !!body.withDriver,
        source: body.source,
        pageUrl: body.pageUrl?.slice(0, 300) || null,
        locale: body.locale,
        ipHash,
        userAgent: req.headers.get("user-agent")?.slice(0, 300) || null,
      },
      select: { id: true },
    });
    return ok(lead, "Request received", 201);
  } catch (error) {
    return handleError(error, "save your request");
  }
}
