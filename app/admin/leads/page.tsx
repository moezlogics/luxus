"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays, Mail, Phone, Search, Trash2, UserRound } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdminHeader, EmptyState, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Status = "NEW" | "CONTACTED" | "BOOKED" | "CLOSED" | "SPAM";
type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  pickupDate: string | null;
  returnDate: string | null;
  withDriver: boolean;
  source: string;
  pageUrl: string | null;
  locale: string;
  status: Status;
  notes: string | null;
  createdAt: string;
  car: { id: string; name: string; model: string; slug: string } | null;
};
type LeadPage = { leads: Lead[]; total: number; page: number; pages: number; counts: Partial<Record<Status, number>> };

const STATUSES: { id: Status; label: string; tone: string }[] = [
  { id: "NEW", label: "New", tone: "bg-amber-100 text-amber-900" },
  { id: "CONTACTED", label: "Contacted", tone: "bg-sky-100 text-sky-900" },
  { id: "BOOKED", label: "Booked", tone: "bg-emerald-100 text-emerald-900" },
  { id: "CLOSED", label: "Closed", tone: "bg-neutral-200 text-neutral-800" },
  { id: "SPAM", label: "Spam", tone: "bg-red-100 text-red-900" },
];
const SOURCE_LABEL: Record<string, string> = { car: "Car page", chauffeur: "Car with driver", contact: "Contact page" };

function fmtDate(v: string | null, withTime = false) {
  if (!v) return "";
  const d = new Date(v);
  return d.toLocaleString("en-GB", withTime ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
}

function waReply(lead: Lead) {
  const digits = lead.phone.replace(/\D/g, "").replace(/^00/, "");
  const car = lead.car ? ` about the ${lead.car.name}` : "";
  const text = lead.locale === "ar" ? `مرحبًا ${lead.name}، شكرًا لتواصلك مع لوكسس لتأجير السيارات.` : `Hi ${lead.name}, thanks for your request${car} at Luxus Car Rental.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export default function LeadsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status | "">("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));

  const { data, isLoading } = useQuery({
    queryKey: ["admin-leads", status, query, page],
    queryFn: () => API.queryGet<LeadPage>({ url: `/api/admin/leads?${params}`, auth: true }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const patch = useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: Status; notes?: string | null }) =>
      API.queryPatch({ url: `/api/admin/leads/${id}`, auth: true, payload: body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-leads"] }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => API.queryDelete({ url: `/api/admin/leads/${id}`, auth: true }),
    onSuccess: () => {
      toast.success("Request deleted");
      qc.invalidateQueries({ queryKey: ["admin-leads"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const counts = data?.counts ?? {};
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div className="max-w-5xl">
      <AdminHeader
        title="Booking requests"
        description="Requests sent from car pages, the car-with-driver page and the contact form. Reply on WhatsApp, then update the status."
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[{ id: "" as const, label: "All", tone: "" }, ...STATUSES].map((s) => {
            const n = s.id ? counts[s.id] ?? 0 : all;
            return (
              <button
                key={s.id || "all"}
                onClick={() => {
                  setStatus(s.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm transition-colors",
                  status === s.id ? "border-foreground bg-foreground text-background" : "hover:bg-accent",
                )}
              >
                {s.label} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or email" className="pl-9" />
        </div>
      </div>

      {isLoading ? (
        <LoadingRows />
      ) : !data?.leads.length ? (
        <EmptyState
          title={query || status ? "No requests match" : "No booking requests yet"}
          text={query || status ? "Clear the search or pick another status." : "Requests appear here as soon as a visitor sends the booking form on the website."}
        />
      ) : (
        <ul className="space-y-3">
          {data.leads.map((lead) => (
            <LeadRow
              key={lead.id}
              lead={lead}
              onStatus={(s) => patch.mutate({ id: lead.id, status: s })}
              onNotes={(notes) => patch.mutate({ id: lead.id, notes }, { onSuccess: () => toast.success("Note saved") })}
              onDelete={() => {
                if (confirm(`Delete the request from ${lead.name}? This cannot be undone.`)) remove.mutate(lead.id);
              }}
            />
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {data.pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function LeadRow({
  lead,
  onStatus,
  onNotes,
  onDelete,
}: {
  lead: Lead;
  onStatus: (s: Status) => void;
  onNotes: (n: string | null) => void;
  onDelete: () => void;
}) {
  const [notes, setNotes] = useState(lead.notes ?? "");
  const tone = STATUSES.find((s) => s.id === lead.status)?.tone;
  return (
    <li className={cn("rounded-xl border bg-card p-4", lead.status === "NEW" && "border-amber-300")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
            <span className="font-semibold">{lead.name}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", tone)}>{STATUSES.find((s) => s.id === lead.status)?.label}</span>
            <span className="text-xs text-muted-foreground">
              {fmtDate(lead.createdAt, true)} from {SOURCE_LABEL[lead.source] ?? lead.source}
              {lead.locale === "ar" ? " (Arabic)" : ""}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline" dir="ltr">
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {lead.phone}
            </a>
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 hover:underline">
                <Mail className="h-3.5 w-3.5" aria-hidden />
                {lead.email}
              </a>
            )}
            {(lead.pickupDate || lead.returnDate) && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                {fmtDate(lead.pickupDate) || "?"} to {fmtDate(lead.returnDate) || "?"}
              </span>
            )}
            {lead.withDriver && <span className="font-medium">With driver</span>}
          </div>
          {lead.car && (
            <p className="mt-1.5 text-sm">
              Car:{" "}
              <Link href={`/cars/${lead.car.slug}`} target="_blank" className="font-medium underline underline-offset-2">
                {lead.car.name}
              </Link>
            </p>
          )}
          {lead.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-muted/60 p-3 text-sm">{lead.message}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild size="sm" className="bg-[#1DA851] text-white hover:bg-[#1DA851]/90">
            <a href={waReply(lead)} target="_blank" rel="noopener" onClick={() => lead.status === "NEW" && onStatus("CONTACTED")}>
              Reply on WhatsApp
            </a>
          </Button>
          <select
            value={lead.status}
            onChange={(e) => onStatus(e.target.value as Status)}
            className="h-9 rounded-md border bg-background px-2 text-sm"
            aria-label="Status"
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <Button size="icon" variant="ghost" onClick={onDelete} aria-label="Delete request">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal note (only visible here)" rows={1} className="min-h-9 text-sm" />
        {notes !== (lead.notes ?? "") && (
          <Button size="sm" variant="outline" onClick={() => onNotes(notes.trim() || null)}>
            Save note
          </Button>
        )}
      </div>
    </li>
  );
}
