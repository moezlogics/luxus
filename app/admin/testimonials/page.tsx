"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminHeader, EmptyState, Field, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  authorName: string;
  authorAvatar: string | null;
  rating: number;
  title: string | null;
  body: string;
  source: string;
  sourceUrl: string | null;
  reviewDate: string;
  carId: string | null;
  isPublished: boolean;
  sortOrder: number;
  translations: { ar?: { title?: string; body?: string } } | null;
  car: { id: string; name: string; model: string } | null;
};
type Form = {
  authorName: string;
  rating: number;
  title: string;
  body: string;
  source: string;
  sourceUrl: string;
  reviewDate: string;
  carId: string;
  isPublished: boolean;
  sortOrder: number;
  arTitle: string;
  arBody: string;
};

const blank: Form = {
  authorName: "",
  rating: 5,
  title: "",
  body: "",
  source: "Google",
  sourceUrl: "",
  reviewDate: new Date().toISOString().slice(0, 10),
  carId: "",
  isPublished: true,
  sortOrder: 0,
  arTitle: "",
  arBody: "",
};

function toForm(r: Review): Form {
  return {
    authorName: r.authorName,
    rating: r.rating,
    title: r.title ?? "",
    body: r.body,
    source: r.source,
    sourceUrl: r.sourceUrl ?? "",
    reviewDate: r.reviewDate.slice(0, 10),
    carId: r.carId ?? "",
    isPublished: r.isPublished,
    sortOrder: r.sortOrder,
    arTitle: r.translations?.ar?.title ?? "",
    arBody: r.translations?.ar?.body ?? "",
  };
}

export default function TestimonialsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);

  const { data: reviews, isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: () => API.queryGet<Review[]>({ url: "/api/admin/testimonials", auth: true }),
  });
  const { data: cars } = useQuery({
    queryKey: ["admin-car-options"],
    queryFn: () => API.queryGet<{ cars: { id: string; name: string; model: string; year: number }[] }>({ url: "/api/admin/cars?limit=100", auth: true }),
    enabled: !!editing,
  });

  const save = useMutation({
    mutationFn: ({ id, form }: { id: string | null; form: Form }) => {
      const { arTitle, arBody, ...rest } = form;
      const payload = { ...rest, ar: { title: arTitle, body: arBody } };
      return id
        ? API.queryPut({ url: `/api/admin/testimonials/${id}`, auth: true, payload })
        : API.queryPost({ url: "/api/admin/testimonials", auth: true, payload });
    },
    onSuccess: () => {
      toast.success("Review saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not save the review")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => API.queryDelete({ url: `/api/admin/testimonials/${id}`, auth: true }),
    onSuccess: () => {
      toast.success("Review deleted");
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const toggle = useMutation({
    mutationFn: (r: Review) => {
      const { arTitle, arBody, ...rest } = toForm(r);
      return API.queryPut({ url: `/api/admin/testimonials/${r.id}`, auth: true, payload: { ...rest, isPublished: !r.isPublished, ar: { title: arTitle, body: arBody } } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-testimonials"] }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const f = editing?.form;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEditing((e) => (e ? { ...e, form: { ...e.form, [k]: v } } : e));

  return (
    <div className="max-w-5xl">
      <AdminHeader
        title="Customer reviews"
        description="Real reviews from your Google Business profile, shown on the homepage and on the car they mention. Copy the text exactly as the customer wrote it."
        actions={
          <Button onClick={() => setEditing({ id: null, form: blank })}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add review
          </Button>
        }
      />

      {isLoading ? (
        <LoadingRows />
      ) : !reviews?.length ? (
        <EmptyState title="No reviews yet" text="Add reviews customers left on Google so visitors can read them on the site." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.id} className={cn("flex flex-col rounded-xl border bg-card p-4", !r.isPublished && "opacity-60")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.authorName}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <span className="flex">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={cn("h-3.5 w-3.5", i < r.rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40")} />
                      ))}
                    </span>
                    {new Date(r.reviewDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    {r.car && ` · ${r.car.name}`}
                  </p>
                </div>
                <Switch checked={r.isPublished} onCheckedChange={() => toggle.mutate(r)} aria-label="Shown on the website" />
              </div>
              {r.title && <p className="mt-3 text-sm font-medium">{r.title}</p>}
              <p className="mt-1 line-clamp-4 flex-1 text-sm text-muted-foreground">{r.body}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className={cn("text-xs", r.translations?.ar?.body ? "text-emerald-700" : "text-muted-foreground")}>
                  {r.translations?.ar?.body ? "Arabic added" : "English only"}
                </span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing({ id: r.id, form: toForm(r) })}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete review"
                    onClick={() => confirm(`Delete the review by ${r.authorName}?`) && remove.mutate(r.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Edit review" : "Add review"}</DialogTitle>
          </DialogHeader>
          {f && (
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(editing!);
              }}
            >
              <Field label="Customer name">
                <Input value={f.authorName} onChange={(e) => set("authorName", e.target.value)} required />
              </Field>
              <Field label="Rating">
                <select value={f.rating} onChange={(e) => set("rating", Number(e.target.value))} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} star{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Headline (optional)" className="sm:col-span-2">
                <Input value={f.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field label="Review text" className="sm:col-span-2">
                <Textarea value={f.body} onChange={(e) => set("body", e.target.value)} rows={5} required minLength={10} />
              </Field>
              <Field label="Date of the review">
                <Input type="date" value={f.reviewDate} onChange={(e) => set("reviewDate", e.target.value)} required />
              </Field>
              <Field label="Car rented (optional)" hint="The review is also shown on that car's page.">
                <select value={f.carId} onChange={(e) => set("carId", e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                  <option value="">No specific car</option>
                  {cars?.cars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.year})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Source">
                <Input value={f.source} onChange={(e) => set("source", e.target.value)} />
              </Field>
              <Field label="Link to the review (optional)">
                <Input type="url" value={f.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://maps.app.goo.gl/..." />
              </Field>
              <Field label="Order" hint="Lower numbers show first.">
                <Input type="number" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
              </Field>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <span className="text-sm font-medium">Show on the website</span>
                <Switch checked={f.isPublished} onCheckedChange={(c) => set("isPublished", c)} />
              </div>
              <div className="space-y-4 rounded-lg bg-muted/50 p-4 sm:col-span-2">
                <p className="text-sm font-medium">Arabic version (optional)</p>
                <Field label="Headline in Arabic">
                  <Input value={f.arTitle} onChange={(e) => set("arTitle", e.target.value)} dir="rtl" />
                </Field>
                <Field label="Review text in Arabic" hint="Leave empty to show the English text on the Arabic site.">
                  <Textarea value={f.arBody} onChange={(e) => set("arBody", e.target.value)} rows={4} dir="rtl" />
                </Field>
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save review
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
