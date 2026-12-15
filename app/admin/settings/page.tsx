"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Loader2 } from "lucide-react";
import { API } from "@/lib/api";
import { SETTING_DEFAULTS, SETTING_FIELDS, SETTING_GROUPS, type SettingGroup, type SettingKey } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AdminHeader, Field, ImageField, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Pair = { key: string; value: string };
const KEYS = Object.keys(SETTING_FIELDS) as SettingKey[];

export default function SettingsPage() {
  const qc = useQueryClient();
  const [group, setGroup] = useState<SettingGroup>("branding");
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => API.queryGet<Pair[]>({ url: "/api/admin/settings", auth: true }),
  });

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab && SETTING_GROUPS.some((g) => g.id === tab)) setGroup(tab as SettingGroup);
  }, []);

  useEffect(() => {
    if (!data) return;
    const map: Record<string, string> = {};
    for (const k of KEYS) map[k] = SETTING_DEFAULTS[k];
    for (const p of data) if (p.key in SETTING_FIELDS) map[p.key] = p.value;
    setValues(map);
    setSaved(map);
  }, [data]);

  const dirty = useMemo(() => KEYS.filter((k) => (values[k] ?? "") !== (saved[k] ?? "")), [values, saved]);

  const save = useMutation({
    mutationFn: () =>
      API.queryPut({ url: "/api/admin/settings", auth: true, payload: { pairs: dirty.map((k) => ({ key: k, value: values[k] ?? "" })) } }),
    onSuccess: () => {
      setSaved(values);
      toast.success(`Saved ${dirty.length} setting${dirty.length === 1 ? "" : "s"}. The site updates within a minute.`);
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not save settings")),
  });

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));
  const groupKeys = KEYS.filter((k) => SETTING_FIELDS[k].group === group);
  const groupInfo = SETTING_GROUPS.find((g) => g.id === group)!;

  return (
    <div className="max-w-4xl pb-24">
      <AdminHeader
        title="Site settings"
        description="Branding, business details, social links and languages. Changes apply across the website."
        actions={
          <Button asChild variant="outline" size="sm">
            <a href="/" target="_blank" rel="noopener">
              View site <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
        }
      />

      <div className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b" role="tablist">
        {SETTING_GROUPS.map((g) => {
          const changed = dirty.some((k) => SETTING_FIELDS[k].group === g.id);
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={group === g.id}
              onClick={() => setGroup(g.id)}
              className={cn(
                "-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                group === g.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {g.label}
              {changed && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" aria-label="unsaved" />}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <LoadingRows rows={5} />
      ) : (
        <section>
          <p className="mb-5 text-sm text-muted-foreground">{groupInfo.hint}</p>
          <div className="grid gap-5 sm:grid-cols-2">
            {groupKeys.map((k) => {
              const f = SETTING_FIELDS[k] as { label: string; type: string; dir?: "rtl" };
              const v = values[k] ?? "";
              const wide = f.type === "textarea" || f.type === "image";
              if (f.type === "boolean") {
                return (
                  <div key={k} className="flex items-center justify-between gap-4 rounded-lg border p-4 sm:col-span-2">
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      {k === "ARABIC_ENABLED" && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Off: the language switch is hidden and every visitor sees English. On: visitors can switch to Arabic in the
                          header; the address stays the same and the choice is remembered on their device.
                        </p>
                      )}
                    </div>
                    <Switch checked={v === "true"} onCheckedChange={(c) => set(k, c ? "true" : "false")} />
                  </div>
                );
              }
              return (
                <Field key={k} label={f.label} className={wide ? "sm:col-span-2" : undefined}>
                  {f.type === "textarea" ? (
                    <Textarea value={v} onChange={(e) => set(k, e.target.value)} rows={3} dir={f.dir} />
                  ) : f.type === "image" ? (
                    <ImageField value={v} onChange={(url) => set(k, url)} previewClassName={k === "SITE_LOGO_DARK" ? "bg-neutral-800" : undefined} />
                  ) : f.type === "color" ? (
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"}
                        onChange={(e) => set(k, e.target.value)}
                        className="h-10 w-12 cursor-pointer rounded-md border bg-transparent p-1"
                        aria-label={f.label}
                      />
                      <Input value={v} onChange={(e) => set(k, e.target.value)} placeholder="#946A40" className="font-mono" />
                    </div>
                  ) : (
                    <Input value={v} type={f.type === "url" ? "url" : "text"} onChange={(e) => set(k, e.target.value)} dir={f.dir} />
                  )}
                </Field>
              );
            })}
          </div>
        </section>
      )}

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur transition-transform lg:start-64",
          dirty.length ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex max-w-4xl items-center justify-between gap-3 px-6 py-3">
          <p className="text-sm text-muted-foreground">
            {dirty.length} unsaved change{dirty.length === 1 ? "" : "s"}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setValues(saved)} disabled={save.isPending}>
              Discard
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
