"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { API } from "@/lib/api";
import type { TMetaData } from "@/lib/validations";
import { PAGE_METATAGS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AdminHeader, Field, ImageField, LoadingRows, errorMessage } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Row = TMetaData & { ogImage?: string | null; noindex?: boolean };

/** Listing pages whose title and description come from this screen. */
const PAGES: { key: TMetaData["page"]; name: string; path: string }[] = [
  { key: PAGE_METATAGS.HOME, name: "Homepage", path: "/" },
  { key: PAGE_METATAGS.CARS, name: "All cars", path: "/cars" },
  { key: PAGE_METATAGS.BRANDS, name: "Brands", path: "/brands" },
  { key: PAGE_METATAGS.CATEGORIES, name: "Car types", path: "/categories" },
  { key: PAGE_METATAGS.RENT_WITH_DRIVER, name: "Car with driver", path: "/car-with-driver" },
  { key: PAGE_METATAGS.BLOGS, name: "Blog", path: "/blog" },
  { key: PAGE_METATAGS.CONTACT, name: "Contact", path: "/company/contact" },
];
const TITLE_MAX = 60;
const DESC_MAX = 155;

function Counter({ n, max }: { n: number; max: number }) {
  return <span className={cn("tabular-nums", n > max ? "text-red-600" : n > max - 10 ? "text-amber-600" : "text-muted-foreground")}>{n}/{max}</span>;
}

export default function MetadataPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-metadata"],
    queryFn: () => API.queryGet<Row[]>({ url: "/api/admin/metadata", auth: true }),
  });

  return (
    <div className="max-w-4xl">
      <AdminHeader
        title="Page titles"
        description={
          <>
            The title and description Google shows for each main page. Car, brand, category and article pages have their own SEO fields in
            their editors. About, privacy and terms are edited in <Link href="/admin/pages" className="underline">Pages</Link>. Arabic versions
            are in <Link href="/admin/translations?kind=metadata" className="underline">Arabic translations</Link>.
          </>
        }
      />
      {isLoading ? (
        <LoadingRows rows={7} />
      ) : (
        <div className="space-y-4">
          {PAGES.map((p) => (
            <MetaCard key={p.key} page={p} row={data?.find((r) => r.page === p.key)} />
          ))}
        </div>
      )}
    </div>
  );
}

function MetaCard({ page, row }: { page: (typeof PAGES)[number]; row?: Row }) {
  const qc = useQueryClient();
  const initial = {
    title: row?.title ?? "",
    description: row?.description ?? "",
    ogImage: row?.ogImage ?? "",
    noindex: row?.noindex ?? false,
  };
  const [v, setV] = useState(initial);
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);

  const save = useMutation({
    mutationFn: () =>
      API.queryPost({
        url: "/api/admin/metadata",
        auth: true,
        payload: { page: page.key, title: v.title.trim(), description: v.description.trim(), keywords: row?.keywords ?? "", ogImage: v.ogImage || null, noindex: v.noindex },
      }),
    onSuccess: () => {
      toast.success(`${page.name} saved`);
      qc.invalidateQueries({ queryKey: ["admin-metadata"] });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not save")),
  });

  return (
    <section className="rounded-xl border p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{page.name}</h2>
          <a href={page.path} target="_blank" rel="noopener" className="text-xs text-muted-foreground hover:underline">
            luxuscarrental.com{page.path === "/" ? "" : page.path}
          </a>
        </div>
        {!row && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Using the default text</span>}
      </div>

      <div className="mb-4 rounded-lg bg-muted/50 p-3" aria-label="Google preview">
        <p className="truncate text-xs text-muted-foreground">luxuscarrental.com{page.path === "/" ? "" : ` › ${page.path.slice(1).replace(/\//g, " › ")}`}</p>
        <p className="truncate text-[17px] leading-6 text-[#1a0dab]">{v.title || "Title not set"}</p>
        <p className="line-clamp-2 text-sm text-muted-foreground">{v.description || "Description not set"}</p>
      </div>

      <div className="grid gap-4">
        <Field label="Title" hint={<Counter n={v.title.length} max={TITLE_MAX} />}>
          <Input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
        </Field>
        <Field label="Description" hint={<Counter n={v.description.length} max={DESC_MAX} />}>
          <Textarea value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} rows={3} />
        </Field>
        <Field label="Share image (optional, 1200×630)" hint="Shown when the page is shared on WhatsApp or social media. Leave empty to use the default from Settings.">
          <ImageField value={v.ogImage} onChange={(url) => setV({ ...v, ogImage: url })} previewClassName="w-32" />
        </Field>
        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">Hide from Google</p>
            <p className="text-xs text-muted-foreground">Only for pages that should not appear in search results.</p>
          </div>
          <Switch checked={v.noindex} onCheckedChange={(c) => setV({ ...v, noindex: c })} />
        </div>
      </div>

      {dirty && (
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setV(initial)} disabled={save.isPending}>
            Discard
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || !v.title.trim() || !v.description.trim()}>
            {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      )}
    </section>
  );
}
