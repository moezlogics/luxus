"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { AdminHeader, EmptyState, LoadingRows } from "@/components/admin/cms/kit";
import { cn } from "@/lib/utils";

type Severity = "high" | "medium" | "low";
type Issue = { severity: Severity; area: string; item: string; problem: string; fix: string; editUrl?: string };
type Report = { issues: Issue[]; counts: Record<Severity, number> };

const SEVERITY: Record<Severity, { label: string; hint: string; dot: string }> = {
  high: { label: "Fix first", hint: "Wrong information on the site or a missing basic", dot: "bg-red-600" },
  medium: { label: "Important", hint: "Hurts search ranking or trust", dot: "bg-amber-500" },
  low: { label: "Nice to fix", hint: "Small improvements", dot: "bg-neutral-400" },
};

export default function AuditPage() {
  const [severity, setSeverity] = useState<Severity | "">("");
  const [area, setArea] = useState("");
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () => API.queryGet<Report>({ url: "/api/admin/audit", auth: true }),
  });

  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of data?.issues ?? []) if (!severity || i.severity === severity) m.set(i.area, (m.get(i.area) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [data, severity]);

  const issues = (data?.issues ?? []).filter((i) => (!severity || i.severity === severity) && (!area || i.area === area));
  const total = data?.issues.length ?? 0;

  return (
    <div className="max-w-5xl">
      <AdminHeader
        title="Content health"
        description="Checks every live car, brand, category, article and setting for problems that show wrong information or hurt Google ranking. Each item links to where you fix it."
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("mr-1.5 h-4 w-4", isFetching && "animate-spin")} />
            Check again
          </Button>
        }
      />

      {isLoading ? (
        <LoadingRows rows={6} />
      ) : !total ? (
        <EmptyState title="No problems found" text="Every check passed. Run it again after adding cars or articles." />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
            {(Object.keys(SEVERITY) as Severity[]).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSeverity(severity === s ? "" : s);
                  setArea("");
                }}
                className={cn("rounded-xl border p-3 text-left transition-colors hover:bg-accent/50 sm:p-4", severity === s && "border-foreground")}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn("h-2 w-2 rounded-full", SEVERITY[s].dot)} aria-hidden />
                  {SEVERITY[s].label}
                </span>
                <span className="mt-1 block text-2xl font-semibold tabular-nums">{data!.counts[s]}</span>
                <span className="hidden text-xs text-muted-foreground sm:block">{SEVERITY[s].hint}</span>
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5">
            <button
              onClick={() => setArea("")}
              className={cn("rounded-full border px-3 py-1.5 text-sm", !area ? "border-foreground bg-foreground text-background" : "hover:bg-accent")}
            >
              All areas
            </button>
            {areas.map(([a, n]) => (
              <button
                key={a}
                onClick={() => setArea(area === a ? "" : a)}
                className={cn("rounded-full border px-3 py-1.5 text-sm", area === a ? "border-foreground bg-foreground text-background" : "hover:bg-accent")}
              >
                {a} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            ))}
          </div>

          <ul className="divide-y rounded-xl border">
            {issues.map((i, idx) => (
              <li key={`${i.item}-${i.problem}-${idx}`} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", SEVERITY[i.severity].dot)} aria-label={SEVERITY[i.severity].label} />
                  <div className="min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{i.item}</span>
                      <span className="text-muted-foreground"> in {i.area}</span>
                    </p>
                    <p className="mt-0.5 text-sm">{i.problem}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{i.fix}</p>
                  </div>
                </div>
                {i.editUrl && (
                  <Button asChild size="sm" variant="outline" className="shrink-0 self-start">
                    <Link href={i.editUrl}>Fix</Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
