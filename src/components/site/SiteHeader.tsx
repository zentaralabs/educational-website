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
    <header className="border-b border-ink/10 bg-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-0 px-4 py-3 sm:px-6 lg:flex-nowrap">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-lg font-semibold tracking-tight text-ink"
        >
          <span aria-hidden className="logo-mark" />
          <span>Where To Apply</span>
          <span className="ml-1 border-l border-line pl-3 font-utility text-xs font-medium tracking-wide text-slate uppercase">Australia</span>
        </Link>

        <HeaderNav />
      </div>
    </header>
  );
}
