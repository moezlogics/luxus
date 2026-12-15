import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Native <details> accordion: works without JavaScript and is fully crawlable. */
export function FaqList({
  items,
  className,
  plain,
}: {
  items: { id: string; question: string; answer: string; html?: boolean; lang?: string }[];
  className?: string;
  /** Without the white card, for use inside another card. */
  plain?: boolean;
}) {
  return (
    <div className={cn(plain ? "divide-y divide-line" : "divide-y divide-line rounded-card bg-white px-5 ring-1 ring-line md:px-6", className)}>
      {items.map((item) => (
        <details key={item.id} className="group" lang={item.lang} dir={item.lang === "en" ? "ltr" : undefined}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-start text-[15px] font-bold text-ink md:py-5 md:text-[16px] [&::-webkit-details-marker]:hidden">
            {item.question}
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-ink transition-colors group-open:bg-asphalt group-open:text-white">
              <Plus className="h-4 w-4 transition-transform duration-200 group-open:rotate-45" aria-hidden />
            </span>
          </summary>
          {item.html ? (
            <div className="rich pb-5 text-[15px] text-steel" dangerouslySetInnerHTML={{ __html: item.answer }} />
          ) : (
            <p className="whitespace-pre-line pb-5 text-[15px] leading-7 text-steel">{item.answer}</p>
          )}
        </details>
      ))}
    </div>
  );
}
