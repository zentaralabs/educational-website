import Link from "next/link";
import { EDITORIAL_PUBLISHER } from "@/lib/editorial-team";
import { BlogListDates } from "@/components/site/BlogListDates";

/**
 * Card for the /blog grid. Site styling (thin border, small radius, green
 * accent) — not the guides PostCard, so the two indexes can diverge.
 * `featured` spans both columns and lays out wider.
 */
export function BlogCard({
  href,
  title,
  excerpt,
  tags,
  date,
  lastChecked,
  author,
  readingMinutes,
  featured = false,
}: {
  href: string;
  title: string;
  excerpt?: string | null;
  tags?: string[] | null;
  date?: string | null;
  lastChecked?: string | null;
  author?: string | null;
  readingMinutes: number;
  featured?: boolean;
}) {
  const primaryTag = tags?.[0];

  return (
    <Link
      href={href}
      prefetch={false}
      className={`group flex min-w-0 flex-col rounded-xl border transition-colors hover:border-status-open/60 ${
        featured
          ? "border-status-open/25 bg-status-open/[0.04] p-4 sm:col-span-2 sm:p-5"
          : "border-line bg-paper p-4"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 font-body text-xs font-medium text-status-open">
        {featured && <span>Latest</span>}
        {featured && primaryTag && <span aria-hidden className="text-ink/25">·</span>}
        {primaryTag && <span className={featured ? "text-slate" : ""}>{primaryTag.replace(/-/g, " ")}</span>}
      </div>

      <h3
        className={`mt-2 font-body font-semibold leading-snug text-ink group-hover:underline break-words ${
          featured ? "text-lg sm:text-xl" : "text-base"
        }`}
      >
        {title}
      </h3>

      {excerpt && (
        <p
          className={`mt-2 font-body text-slate ${
            featured ? "text-sm leading-relaxed" : "line-clamp-3 text-sm"
          }`}
        >
          {excerpt}
        </p>
      )}

      <div className="mt-auto pt-3">
        <p className="font-body text-sm font-semibold text-ink">
          <span className="font-normal text-slate">Published by </span>{EDITORIAL_PUBLISHER}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-body text-xs text-slate">
          {author && <span>Original byline: {author}</span>}
          {author && <span aria-hidden className="text-ink/25">·</span>}
          <span>{readingMinutes} min</span>
        </div>
      </div>
      <BlogListDates published={date} checked={lastChecked} />
    </Link>
  );
}
