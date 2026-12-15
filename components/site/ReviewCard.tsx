import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Star } from "lucide-react";
import { tr, type Locale } from "@/lib/i18n-content";
import { asDate } from "@/lib/dates";

type Review = {
  id: string;
  authorName: string;
  authorAvatar: string | null;
  rating: number;
  title: string | null;
  body: string;
  source: string;
  sourceUrl: string | null;
  reviewDate: Date;
  translations: unknown;
};

export async function ReviewCard({ review, locale }: { review: Review; locale: Locale }) {
  const [t, format] = await Promise.all([getTranslations("reviews"), getFormatter()]);
  const body = tr<string>(review, "body", locale);
  const title = tr<string | null>(review, "title", locale);
  const native = locale === "en" || body !== review.body;
  return (
    <figure className="flex h-full flex-col rounded-card bg-white p-5 ring-1 ring-line md:p-6">
      <div className="flex items-center gap-0.5" aria-label={t("rating", { rating: review.rating })} role="img">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            aria-hidden
            className={i < review.rating ? "h-4 w-4 fill-[#E8A33D] text-[#E8A33D]" : "h-4 w-4 text-line"}
            strokeWidth={1.5}
          />
        ))}
      </div>
      <blockquote className="mt-3 flex-1" lang={native ? undefined : "en"} dir={native ? undefined : "ltr"}>
        {title && <p className="text-[16px] font-bold text-ink">{title}</p>}
        <p className="mt-1.5 line-clamp-6 text-[15px] leading-7 text-ink/75">{body}</p>
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3 border-t border-dashed border-line pt-4">
        {review.authorAvatar ? (
          <Image
            src={review.authorAvatar}
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 rounded-full bg-mist object-cover"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-highlight text-[14px] font-bold text-ink">
            {review.authorName.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-ink">{review.authorName}</p>
          <p className="text-[12px] text-steel">
            {format.dateTime(asDate(review.reviewDate), { year: "numeric", month: "short", day: "numeric" })}
            {review.sourceUrl && (
              <>
                {" "}
                <a href={review.sourceUrl} target="_blank" rel="noopener nofollow" className="ms-1 underline underline-offset-2 hover:text-ink">
                  {t("readOnGoogle", { source: review.source })}
                </a>
              </>
            )}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
