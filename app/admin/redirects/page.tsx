"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Loader2, Pencil, Search, Trash2 } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AdminHeader, EmptyState, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Redirect = {
  id: string;
  source: string;
  destination: string;
  permanent: boolean;
  isActive: boolean;
  hits: number;
  lastHitAt: string | null;
  note: string | null;
};
type Draft = { source: string; destination: string; permanent: boolean; isActive: boolean; note: string };
const blank: Draft = { source: "", destination: "", permanent: true, isActive: true, note: "" };

export default function RedirectsPage() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-redirects"],
    queryFn: () => API.queryGet<Redirect[]>({ url: "/api/admin/redirects", auth: true }),
  });

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (data ?? []).filter((r) => !q || r.source.toLowerCase().includes(q) || r.destination.toLowerCase().includes(q));
  }, [data, filter]);

  const save = useMutation({
    mutationFn: ({ id, body }: { id: string | null; body: Draft }) =>
      id
        ? API.queryPut({ url: `/api/admin/redirects/${id}`, auth: true, payload: { ...body, note: body.note || null } })
        : API.queryPost({ url: "/api/admin/redirects", auth: true, payload: { ...body, note: body.note || null } }),
    onSuccess: (_d, v) => {
      toast.success(v.id ? "Redirect updated" : "Redirect added. It is live within a minute.");
      setDraft(blank);
      setEditId(null);
      qc.invalidateQueries({ queryKey: ["admin-redirects"] });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not save the redirect")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => API.queryDelete({ url: `/api/admin/redirects/${id}`, auth: true }),
    onSuccess: () => {
      toast.success("Redirect deleted");
      qc.invalidateQueries({ queryKey: ["admin-redirects"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const toDraft = (r: Redirect): Draft => ({ source: r.source, destination: r.destination, permanent: r.permanent, isActive: r.isActive, note: r.note ?? "" });

  return (
    <div className="max-w-5xl">
      <AdminHeader
        title="Redirects"
        description="Send old or changed addresses to the right page, so links from Google and other sites keep working. Use a path such as /old-page. The same rule also covers the Arabic /ar address."
      />

      <form
        className="mb-6 grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-[1fr_auto_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ id: editId, body: draft });
        }}
      >
        <div>
          <label htmlFor="r-src" className="mb-1.5 block text-sm font-medium">
            Old address
          </label>
          <Input id="r-src" value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} placeholder="/cars/old-car-name" required />
        </div>
        <ArrowRight className="mx-auto hidden h-5 w-5 self-end text-muted-foreground md:mb-2.5 md:block" aria-hidden />
        <div>
          <label htmlFor="r-dst" className="mb-1.5 block text-sm font-medium">
            New address
          </label>
          <Input id="r-dst" value={draft.destination} onChange={(e) => setDraft({ ...draft, destination: e.target.value })} placeholder="/cars/new-car-name" required />
        </div>
        <div className="flex items-end gap-2">
          {editId && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditId(null);
                setDraft(blank);
              }}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {editId ? "Save" : "Add redirect"}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:col-span-4">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={draft.permanent} onCheckedChange={(c) => setDraft({ ...draft, permanent: c })} />
            Permanent (301). Turn off only for a temporary move.
          </label>
          <Input
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            placeholder="Note (optional), e.g. car sold in March"
            className="h-9 max-w-sm"
          />
        </div>
      </form>

      <div className="relative mb-3 max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter" className="pl-9" />
      </div>

      {isLoading ? (
        <LoadingRows />
      ) : !rows.length ? (
        <EmptyState title={filter ? "No redirects match" : "No redirects yet"} />
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">From</th>
                <th className="px-4 py-2.5 font-medium">To</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 text-right font-medium">Used</th>
                <th className="px-4 py-2.5 font-medium">Active</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={cn("border-t", !r.isActive && "text-muted-foreground")}>
                  <td className="max-w-[260px] px-4 py-2.5 text-xs">
                    <span className="block truncate font-mono" title={r.source}>
                      {r.source}
                    </span>
                    {r.note && <span className="mt-0.5 block truncate text-muted-foreground">{r.note}</span>}
                  </td>
                  <td className="max-w-[260px] px-4 py-2.5 font-mono text-xs">
                    <a href={r.destination} target="_blank" rel="noopener" className="block truncate hover:underline" title={r.destination}>
                      {r.destination}
                    </a>
                  </td>
                  <td className="px-4 py-2.5">{r.permanent ? "301" : "302"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums" title={r.lastHitAt ? `Last used ${new Date(r.lastHitAt).toLocaleString("en-GB")}` : "Never used"}>
                    {r.hits}
                  </td>
                  <td className="px-4 py-2.5">
                    <Switch
                      checked={r.isActive}
                      onCheckedChange={(c) => save.mutate({ id: r.id, body: { ...toDraft(r), isActive: c } })}
                      aria-label="Active"
                    />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <div className="flex justify-end">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit"
                        onClick={() => {
                          setEditId(r.id);
                          setDraft(toDraft(r));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => confirm(`Delete the redirect from ${r.source}?`) && remove.mutate(r.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
