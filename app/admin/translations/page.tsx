"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, Copy, ExternalLink, Languages, Loader2, Search } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RTE } from "@/components/admin/RTE";
import { AdminHeader, EmptyState, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";
import { AutoTranslatePanel, translateMissingFields } from "@/components/admin/arabic-auto-translate";
import { translatorStatus } from "@/lib/browser-translator";

type Status = "done" | "partial" | "missing";
type Summary = { kind: string; label: string; total: number; done: number; partial: number };
type Item = { id: string; label: string; url?: string; updatedAt: string; status: Status; preview: string };
type FieldType = "text" | "textarea" | "html" | "tiptap" | "list";
type Field = { key: string; label: string; type: FieldType; required?: boolean; en: unknown; ar: unknown };
type Detail = { id: string; label: string; url?: string; status: Status; fields: Field[] };

const STATUS: Record<Status, { label: string; tone: string }> = {
  done: { label: "Translated", tone: "bg-emerald-100 text-emerald-900" },
  partial: { label: "In progress", tone: "bg-amber-100 text-amber-900" },
  missing: { label: "English only", tone: "bg-neutral-100 text-neutral-700" },
};

function tiptapText(node: any): string {
  if (!node || typeof node !== "object") return "";
  if (node.type === "text") return node.text ?? "";
  const inner = (node.content ?? []).map(tiptapText).join(node.type === "doc" ? "\n\n" : "");
  return ["paragraph", "heading", "listItem"].includes(node.type) ? `${inner}\n` : inner;
}

function asText(field: Field, v: unknown): string {
  if (v == null) return "";
  if (field.type === "list") return Array.isArray(v) ? v.join("\n") : String(v);
  return typeof v === "string" ? v : "";
}

export default function TranslationsPage() {
  const [kind, setKind] = useState<string | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setKind(sp.get("kind"));
    setItemId(sp.get("id"));
  }, []);

  function go(k: string | null, id: string | null = null) {
    setKind(k);
    setItemId(id);
    const sp = new URLSearchParams();
    if (k) sp.set("kind", k);
    if (id) sp.set("id", id);
    window.history.replaceState(null, "", `/admin/translations${sp.size ? `?${sp}` : ""}`);
    window.scrollTo({ top: 0 });
  }

  if (kind && itemId) return <Editor kind={kind} id={itemId} onBack={() => go(kind)} />;
  if (kind) return <ItemList kind={kind} onBack={() => go(null)} onOpen={(id) => go(kind, id)} />;
  return <Overview onOpen={(k) => go(k)} />;
}

function Overview({ onOpen }: { onOpen: (kind: string) => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-translations"],
    queryFn: () => API.queryGet<Summary[]>({ url: "/api/admin/translations", auth: true }),
  });
  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => API.queryGet<{ key: string; value: string }[]>({ url: "/api/admin/settings", auth: true }),
  });
  const arabicOn = settings?.find((s) => s.key === "ARABIC_ENABLED")?.value !== "false";

  return (
    <div className="max-w-4xl">
      <AdminHeader
        title="Arabic translations"
        description="Every page has one address. Visitors who pick العربية in the header see the Arabic text you enter here on that same address; anything not translated yet is shown in English. Google indexes the English text."
      />
      {settings && !arabicOn && (
        <p className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          The Arabic site is turned off in Settings → Languages. You can still prepare translations here.
        </p>
      )}
      <AutoTranslatePanel />
      {isLoading ? (
        <LoadingRows rows={6} />
      ) : (
        <ul className="divide-y rounded-xl border">
          {data?.map((s) => {
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
            return (
              <li key={s.kind}>
                <button onClick={() => onOpen(s.kind)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-accent/50">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{s.label}</p>
                    <p className="text-sm text-muted-foreground">
                      {s.done} of {s.total} translated{s.partial ? `, ${s.partial} in progress` : ""}
                    </p>
                  </div>
                  <div className="hidden w-40 sm:block">
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">{pct}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ItemList({ kind, onBack, onOpen }: { kind: string; onBack: () => void; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<Status | "">("");
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-translations", kind],
    queryFn: () => API.queryGet<{ label: string; items: Item[] }>({ url: `/api/admin/translations?kind=${kind}`, auth: true }),
  });
  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.items ?? []).filter((i) => (!filter || i.status === filter) && (!term || i.label.toLowerCase().includes(term)));
  }, [data, filter, q]);

  return (
    <div className="max-w-4xl">
      <button onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> All content
      </button>
      <AdminHeader title={data?.label ?? "Translations"} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["", "missing", "partial", "done"] as const).map((s) => (
            <button
              key={s || "all"}
              onClick={() => setFilter(s)}
              className={cn("rounded-full border px-3 py-1.5 text-sm", filter === s ? "border-foreground bg-foreground text-background" : "hover:bg-accent")}
            >
              {s ? STATUS[s].label : "All"}
              <span className="ml-1 tabular-nums opacity-70">{s ? data?.items.filter((i) => i.status === s).length ?? 0 : data?.items.length ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="pl-9" />
        </div>
      </div>
      {isLoading ? (
        <LoadingRows />
      ) : !items.length ? (
        <EmptyState title="Nothing here" />
      ) : (
        <ul className="divide-y rounded-xl border">
          {items.map((i) => (
            <li key={i.id}>
              <button onClick={() => onOpen(i.id)} className="flex w-full items-start gap-3 p-4 text-left hover:bg-accent/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{i.label}</p>
                  {i.preview && <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{i.preview}</p>}
                </div>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", STATUS[i.status].tone)}>{STATUS[i.status].label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Editor({ kind, id, onBack }: { kind: string; id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [rteKey, setRteKey] = useState(0);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-translation", kind, id],
    queryFn: () => API.queryGet<Detail>({ url: `/api/admin/translations/${kind}/${id}`, auth: true }),
  });

  useEffect(() => {
    if (!data) return;
    const v: Record<string, unknown> = {};
    for (const f of data.fields) v[f.key] = f.type === "tiptap" ? f.ar : asText(f, f.ar);
    setValues(v);
    setRteKey((k) => k + 1);
  }, [data]);

  const save = useMutation({
    mutationFn: () => API.queryPut<{ status: Status }>({ url: `/api/admin/translations/${kind}/${id}`, auth: true, payload: { ar: values } }),
    onSuccess: (res) => {
      toast.success(res?.status === "done" ? "Saved. Arabic visitors now see this text." : "Saved. Fill the required fields to complete the Arabic version.");
      qc.invalidateQueries({ queryKey: ["admin-translations"] });
      qc.invalidateQueries({ queryKey: ["admin-translation", kind, id] });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not save")),
  });

  const set = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }));
  const [canTranslate, setCanTranslate] = useState(false);
  const [translating, setTranslating] = useState(false);
  useEffect(() => {
    translatorStatus().then((s) => setCanTranslate(s !== "unsupported" && s !== "unavailable"));
  }, []);
  async function fillWithTranslation() {
    if (!data) return;
    setTranslating(true);
    try {
      const filled = await translateMissingFields(data.fields, values);
      if (!Object.keys(filled).length) {
        toast.info("Every field already has Arabic text");
        return;
      }
      setValues((s) => ({ ...s, ...filled }));
      setRteKey((k) => k + 1);
      toast.success("Empty fields filled with a machine translation. Check them, then save.");
    } catch (e) {
      toast.error(errorMessage(e, "The translator could not start"));
    } finally {
      setTranslating(false);
    }
  }
  const copyEnglish = (f: Field) => {
    set(f.key, f.type === "tiptap" ? f.en : asText(f, f.en));
    if (f.type === "html" || f.type === "tiptap") setRteKey((k) => k + 1);
  };

  if (isLoading) return <LoadingRows rows={6} />;
  if (error || !data) return <EmptyState title="Could not load this item" text={errorMessage(error)} action={<Button onClick={onBack}>Back</Button>} />;

  return (
    <div className="max-w-6xl pb-24">
      <button onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Back to list
      </button>
      <AdminHeader
        title={data.label}
        description={
          <span className="inline-flex items-center gap-2">
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS[data.status].tone)}>{STATUS[data.status].label}</span>
            Fill the required fields to mark this page as translated.
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {canTranslate && (
              <Button variant="outline" size="sm" onClick={fillWithTranslation} disabled={translating}>
                {translating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Languages className="mr-1.5 h-3.5 w-3.5" />}
                Translate empty fields
              </Button>
            )}
            {data.url && (
              <Button asChild variant="outline" size="sm">
                <a href={`${data.url}?lang=ar`} target="_blank" rel="noopener">
                  Open Arabic page <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </Button>
            )}
          </div>
        }
      />

      <div className="space-y-8">
        {data.fields.map((f) => {
          const en = f.type === "tiptap" ? tiptapText(f.en).trim() : asText(f, f.en);
          const rich = f.type === "html" || f.type === "tiptap";
          return (
            <section key={f.key} className="rounded-xl border">
              <header className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
                <p className="text-sm font-medium">
                  {f.label}
                  {f.required && <span className="ml-1.5 text-xs font-normal text-muted-foreground">required</span>}
                </p>
                {en && (
                  <Button size="sm" variant="ghost" onClick={() => copyEnglish(f)} title="Paste the English text to translate it in place">
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy English
                  </Button>
                )}
              </header>
              <div className={cn("grid gap-0 lg:grid-cols-2", rich && "lg:grid-cols-1 xl:grid-cols-2")}>
                <div className="border-b p-4 lg:border-b-0 lg:border-r">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">English</p>
                  {f.type === "html" ? (
                    <div className="rich max-h-[480px] overflow-y-auto !text-sm" dangerouslySetInnerHTML={{ __html: en || "<p><em>Empty</em></p>" }} />
                  ) : (
                    <p className="max-h-[480px] overflow-y-auto whitespace-pre-line text-sm">{en || <em className="text-muted-foreground">Empty</em>}</p>
                  )}
                </div>
                <div className="p-4" dir="rtl" lang="ar">
                  <p className="mb-2 text-xs font-medium text-muted-foreground" dir="ltr">
                    Arabic
                  </p>
                  {f.type === "text" ? (
                    <Input value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} />
                  ) : f.type === "textarea" || f.type === "list" ? (
                    <Textarea value={String(values[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} rows={f.type === "list" ? 6 : 4} />
                  ) : (
                    <RTE
                      key={`${f.key}-${rteKey}`}
                      value={values[f.key] ?? ""}
                      minHeight="280px"
                      onUpdate={(html, json, text) => set(f.key, text.trim() ? (f.type === "tiptap" ? json : html) : "")}
                    />
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur lg:start-64">
        <div className="flex max-w-6xl items-center justify-end gap-2 px-6 py-3">
          <Button variant="ghost" onClick={onBack}>
            Close
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Save Arabic version
          </Button>
        </div>
      </div>
    </div>
  );
}
