"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Languages, Loader2, Square } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getArabicTranslator,
  translateField,
  translatorStatus,
  type ArabicTranslator,
  type FieldType,
} from "@/lib/browser-translator";

type PendingItem = {
  kind: string;
  id: string;
  label: string;
  fields: { key: string; type: FieldType; en: unknown; hash: string }[];
};

/** Translate one item's pending fields and save them as machine translations. */
async function translateItem(t: ArabicTranslator, item: PendingItem) {
  const ar: Record<string, unknown> = {};
  const auto: Record<string, string> = {};
  for (const f of item.fields) {
    const value = await translateField(t, f.type, f.en);
    if (value === undefined || value === "" || (Array.isArray(value) && !value.length)) continue;
    ar[f.key] = value;
    auto[f.key] = f.hash;
  }
  if (!Object.keys(auto).length) return false;
  await API.queryPut({ url: `/api/admin/translations/${item.kind}/${item.id}`, auth: true, payload: { ar, auto } });
  return true;
}

function useLanguageSettings() {
  const { data } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => API.queryGet<{ key: string; value: string }[]>({ url: "/api/admin/settings", auth: true }),
    staleTime: 60_000,
  });
  const value = (key: string) => data?.find((s) => s.key === key)?.value;
  return {
    loaded: !!data,
    arabicOn: value("ARABIC_ENABLED") !== "false",
    autoOn: value("AUTO_TRANSLATE") !== "false",
  };
}

/**
 * For the car editor: call `prepare()` first thing in the submit handler
 * (Chrome only allows the one-off model download right after a click), then
 * `afterSave(carId)` once the car is saved. Translation runs in the
 * background and survives navigating to another admin page.
 */
export function useCarAutoTranslate() {
  const settings = useLanguageSettings();
  const pending = useRef<Promise<ArabicTranslator> | null>(null);
  const [usable, setUsable] = useState(false);
  useEffect(() => {
    translatorStatus().then((s) => setUsable(s !== "unsupported" && s !== "unavailable"));
  }, []);
  return {
    prepare() {
      pending.current = null;
      if (!usable || !settings.arabicOn || !settings.autoOn) return;
      const p = getArabicTranslator();
      p.catch(() => {});
      pending.current = p;
    },
    afterSave(carId: string | undefined) {
      const p = pending.current;
      pending.current = null;
      if (p && carId) void translateCarInBackground(carId, p);
    },
  };
}

async function translateCarInBackground(carId: string, translator: Promise<ArabicTranslator>) {
  try {
    const { items } = await API.queryGet<{ items: PendingItem[] }>({ url: `/api/admin/translations/auto?car=${carId}`, auth: true });
    if (!items.length) return;
    const id = toast.loading("Translating this car into Arabic…");
    const t = await translator;
    let saved = 0;
    for (const item of items) if (await translateItem(t, item)) saved++;
    toast.success(saved ? "Arabic version of the car updated" : "Arabic version is up to date", { id });
  } catch (e) {
    toast.error(`Arabic translation did not finish: ${(e as Error).message}. Use Arabic translations → Translate missing to retry.`);
  }
}

const KIND_OPTIONS: { kind: string; label: string; on: boolean }[] = [
  { kind: "car", label: "Cars", on: true },
  { kind: "carfeature", label: "Car features", on: true },
  { kind: "carfaq", label: "Car FAQs", on: true },
  { kind: "brand", label: "Brands", on: true },
  { kind: "category", label: "Car types", on: true },
  { kind: "page", label: "Pages", on: true },
  { kind: "testimonial", label: "Reviews", on: true },
  { kind: "metadata", label: "Page titles", on: true },
  { kind: "blog", label: "Blog posts", on: false },
];

type Run = { total: number; done: number; failed: number; current: string };

/** Admin → Arabic translations: translate everything that is still English, for free, in this browser. */
export function AutoTranslatePanel() {
  const qc = useQueryClient();
  const settings = useLanguageSettings();
  const [status, setStatus] = useState<string>("checking");
  const [kinds, setKinds] = useState(() => new Set(KIND_OPTIONS.filter((o) => o.on).map((o) => o.kind)));
  const [download, setDownload] = useState<number | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);

  useEffect(() => {
    translatorStatus().then(setStatus);
  }, []);

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function start() {
    // Must be the first call after the click: Chrome may need to download the model.
    const translator = getArabicTranslator((f) => setDownload(f));
    setBusy(true);
    stop.current = false;
    setRun(null);
    try {
      const t = await translator;
      setDownload(null);
      setStatus("available");
      const { items } = await API.queryGet<{ items: PendingItem[] }>({
        url: `/api/admin/translations/auto?kinds=${[...kinds].join(",")}`,
        auth: true,
      });
      if (!items.length) {
        toast.success("Everything selected is already in Arabic");
        return;
      }
      const state: Run = { total: items.length, done: 0, failed: 0, current: "" };
      for (const item of items) {
        if (stop.current) break;
        setRun({ ...state, current: item.label });
        try {
          await translateItem(t, item);
        } catch {
          state.failed++;
        }
        state.done++;
        setRun({ ...state });
      }
      setRun({ ...state, current: "" });
      toast.success(
        stop.current
          ? `Stopped. ${state.done - state.failed} items translated.`
          : `Done. ${state.done - state.failed} items translated${state.failed ? `, ${state.failed} failed` : ""}.`,
      );
    } catch (e) {
      toast.error((e as Error).message || "The translator could not start");
    } finally {
      setBusy(false);
      setDownload(null);
      qc.invalidateQueries({ queryKey: ["admin-translations"] });
    }
  }

  const unsupported = status === "unsupported" || status === "unavailable";
  const pct = run ? Math.round((run.done / run.total) * 100) : 0;

  return (
    <section className="mb-6 rounded-xl border p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted">
          <Languages className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Translate missing content automatically</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Free. Uses the translator built into Google Chrome on this computer, so there is no API key or cost. Text you wrote or
            edited by hand in Arabic is never replaced. Cars are also translated each time you save one
            {settings.loaded && !settings.autoOn ? " (turned off in Settings → Languages)" : ""}.
          </p>

          {unsupported ? (
            <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              This browser has no built-in translator. Open the admin in Google Chrome 138 or newer on a Windows, Mac or Linux
              computer.
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                {KIND_OPTIONS.map((o) => (
                  <label key={o.kind} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={kinds.has(o.kind)}
                      disabled={busy}
                      onCheckedChange={(c) =>
                        setKinds((s) => {
                          const next = new Set(s);
                          if (c) next.add(o.kind);
                          else next.delete(o.kind);
                          return next;
                        })
                      }
                    />
                    {o.label}
                  </label>
                ))}
              </div>

              {download !== null && (
                <p className="mt-3 text-sm text-muted-foreground">Downloading Chrome's Arabic translator… {Math.round(download * 100)}%</p>
              )}
              {run && (
                <div className="mt-4">
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 truncate text-sm text-muted-foreground">
                    {run.done} of {run.total}
                    {run.failed ? `, ${run.failed} failed` : ""}
                    {run.current ? ` · ${run.current}` : ""}
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button onClick={start} disabled={busy || !kinds.size || status === "checking"}>
                  {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  {busy ? "Translating…" : "Translate missing"}
                </Button>
                {busy && (
                  <Button variant="outline" onClick={() => (stop.current = true)}>
                    <Square className="mr-1.5 h-3.5 w-3.5" /> Stop
                  </Button>
                )}
                {busy && <span className="text-xs text-muted-foreground">Keep this tab open until it finishes.</span>}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Editor helper: fill empty Arabic fields of the open item with a machine translation for review. */
export async function translateMissingFields(
  fields: { key: string; type: FieldType; en: unknown }[],
  current: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const t = await getArabicTranslator();
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const has = current[f.key];
    if (has && (typeof has !== "string" || has.trim())) continue;
    const v = await translateField(t, f.type, f.en);
    if (v === undefined) continue;
    out[f.key] = Array.isArray(v) ? v.join("\n") : v;
  }
  return out;
}
