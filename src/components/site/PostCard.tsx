import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/site/icons";

/**
 * Listing card for the /guides and /blog indexes. `featured` gives the
 * lead item a larger title and a tinted panel; the default is a compact
 * row that reads well stacked.
 */
export function PostCard({
  href,
  eyebrow,
  title,
  excerpt,
  featured = false,
  isNew = false,
  prefetch,
  compact = false,
}: {
  href: string;
  eyebrow?: string;
  title: string;
  excerpt?: string | null;
  featured?: boolean;
  isNew?: boolean;
  /** Home chooses on-demand navigation for below-fold cards. */
  prefetch?: boolean;
  /** Opt-in compact catalogue styling; existing blog/home cards unchanged. */
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={`group flex flex-col gap-2 rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[var(--shadow-card-hover)] ${
        featured
          ? "border-brand/25 bg-mist p-6 sm:p-8"
          : compact ? "post-card border-line bg-paper h-full p-3 sm:p-4" : "post-card border-line bg-paper p-5 sm:p-6"
      }`}
    >
      {(eyebrow || isNew) && (
        <span className="flex items-center gap-2 font-utility text-xs font-semibold tracking-wide uppercase">
          {isNew && (
            <span className="rounded-full bg-brand px-2 py-0.5 text-white">
              New
            </span>
          )}
          {eyebrow && <span className="text-brand">{eyebrow}</span>}
        </span>
      )}
      <span className="flex items-start justify-between gap-3">
        <span
          className={`font-display font-semibold text-ink text-balance group-hover:underline ${
            featured ? "text-xl sm:text-2xl" : compact ? "text-base leading-snug" : "text-lg"
          }`}
        >
          {title}
        </span>
        <ArrowUpRightIcon className="mt-1.5 h-4 w-4 flex-shrink-0 text-slate transition-colors duration-150 group-hover:text-brand" />
      </span>
      {excerpt && (
        <span
          className={`font-body text-slate ${featured ? "text-base" : compact ? "text-sm leading-relaxed" : "text-[0.95rem]"}`}
        >
          {excerpt}
        </span>
      )}
    </Link>
  );
}
