import Image from "next/image";
import { getFormatter } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { tr, type Locale } from "@/lib/i18n-content";
import { mediaUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { asDate } from "@/lib/dates";

type Post = {
  slug: string;
  title: string;
  info: string;
  cover: string;
  createdAt: Date;
  publishedAt: Date | null;
  translations: unknown;
};

export async function BlogCard({
  post,
  locale,
  className,
  priority,
  variant = "card",
}: {
  post: Post;
  locale: Locale;
  className?: string;
  priority?: boolean;
  variant?: "card" | "feature";
}) {
  const format = await getFormatter();
  const title = tr<string>(post, "title", locale);
  const info = tr<string>(post, "info", locale);
  const native = locale === "en" || title !== post.title;
  const date = asDate(post.publishedAt ?? post.createdAt);
  const feature = variant === "feature";

  return (
    <article
      className={cn(
        "group relative h-full rounded-card bg-white p-2 ring-1 ring-line transition duration-300 hover:shadow-lift hover:ring-ink/20",
        feature && "md:grid md:grid-cols-12 md:items-center md:gap-8 md:p-3",
        className,
      )}
    >
      <div className={cn("relative aspect-[16/10] overflow-hidden rounded-photo bg-mist", feature && "md:col-span-7 md:rounded-[20px]")}>
        {post.cover && (
          <Image
            src={mediaUrl(post.cover)}
            alt=""
            fill
            priority={priority}
            sizes={feature ? "(min-width: 768px) 60vw, 92vw" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 92vw"}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className={cn("px-2 pb-2 pt-3", feature && "md:col-span-5 md:px-0 md:py-4 md:pe-6")} lang={native ? undefined : "en"} dir={native ? undefined : "ltr"}>
        <p className="text-[12px] text-steel">
          <time dateTime={date.toISOString()}>{format.dateTime(date, { year: "numeric", month: "long", day: "numeric" })}</time>
        </p>
        <h3
          className={cn(
            "mt-1 line-clamp-2 text-[17px] font-bold leading-snug text-ink",
            feature && "md:line-clamp-3 md:font-wide md:text-[28px] md:leading-[1.15]",
          )}
        >
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        {info && <p className={cn("mt-1.5 line-clamp-2 text-[14px] leading-6 text-steel", feature && "md:mt-3 md:line-clamp-4 md:text-[16px] md:leading-7")}>{info}</p>}
      </div>
    </article>
  );
}
