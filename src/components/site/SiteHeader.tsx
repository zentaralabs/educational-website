import Link from "next/link";
import { HeaderNav } from "@/components/site/HeaderNav";

/**
 * Persistent top nav. Stays a server component; the interactive grouped
 * menus live in HeaderNav (client). Faceted filtering lives on listing
 * pages instead of deep menus here. The domestic/international toggle lives
 * on the homepage under the search box, not here.
 */
export function SiteHeader() {
  return (
    <header className="relative z-30 border-b border-ink/10 bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-2 px-4 py-2 sm:gap-x-4 sm:px-6 lg:py-3">
        <Link prefetch={false}
          href="/"
          className="flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-lg font-semibold tracking-tight text-ink"
        >
          {/* Decorative mark: the adjacent text remains the accessible name. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark-positive.svg" alt="" width={30} height={20} className="h-5 w-[1.875rem] shrink-0" />
          <span>Where To Apply</span>
          <span className="ml-1 hidden border-l border-line pl-3 font-utility sm:inline text-xs font-medium tracking-wide text-slate uppercase">Australia</span>
        </Link>

        <HeaderNav />
      </div>
    </header>
  );
}
