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
      className={`group flex flex-col rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/40 hover:shadow-[0_14px_36px_-18px_rgba(22,35,63,0.28)] ${
        featured
          ? "border-status-open/25 bg-status-open/[0.04] p-6 sm:col-span-2 sm:p-8"
          : "border-line bg-paper p-5"
      }`}
    >
      <div className="flex items-center gap-2 font-utility text-xs tracking-wide text-status-open uppercase">
        {featured && <span>Latest</span>}
        {featured && primaryTag && <span aria-hidden className="text-ink/25">·</span>}
        {primaryTag && <span className={featured ? "text-slate" : ""}>{primaryTag.replace(/-/g, " ")}</span>}
      </div>

      <h3
        className={`mt-2 font-display font-semibold text-ink text-balance group-hover:underline ${
          featured ? "text-xl sm:text-2xl" : "text-lg"
        }`}
      >
        {title}
      </h3>

      {excerpt && (
        <p
          className={`mt-2 font-body text-slate ${
            featured ? "text-base leading-relaxed" : "line-clamp-3 text-[0.95rem]"
          }`}
        >
          {excerpt}
        </p>
      )}

      <div className="mt-auto pt-4">
        <p className="font-body text-sm font-semibold text-ink">
          <span className="font-normal text-slate">Published by </span>{EDITORIAL_PUBLISHER}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-utility text-xs text-slate">
          {author && <span>Original byline: {author}</span>}
          {author && <span aria-hidden className="text-ink/25">·</span>}
          <span>{readingMinutes} min</span>
        </div>
      </div>
      <BlogListDates published={date} checked={lastChecked} />
    </Link>
  );
}
