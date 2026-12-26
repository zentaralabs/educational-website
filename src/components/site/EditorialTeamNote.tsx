import Link from "next/link";
import { EDITORIAL_AI_CONTRIBUTORS, EDITORIAL_PUBLISHER, EDITORIAL_TEAM_URL } from "@/lib/editorial-team";

/** Site-level process disclosure, deliberately separate from article bylines. */
export function EditorialTeamNote({ variant }: { variant: "listing" | "article" }) {
  const isListing = variant === "listing";
  return (
    <aside
      aria-label="AI-assisted editorial team"
      className={isListing
        ? "mt-5 rounded-xl border border-line bg-mist/40 px-4 py-3.5 font-body text-sm leading-relaxed text-slate"
        : "mt-4 border-l-2 border-line pl-3 font-body text-xs leading-relaxed text-slate"}
    >
      <p className="font-semibold text-ink">
        {isListing ? EDITORIAL_PUBLISHER : "Site-wide AI editorial assistance"}
      </p>
      {isListing && (
        <p className="mt-1">
          Maintained by Roman Lama, with AI research, drafting and site support.
        </p>
      )}
      <p className="mt-1 text-ink/85">
        AI assistants: {EDITORIAL_AI_CONTRIBUTORS.map(({ name }) => name).join(", ")}.
      </p>
      <p className="mt-1">
        These are project-wide roles, not article-specific authors or reviewers.{" "}
        <Link href={EDITORIAL_TEAM_URL} prefetch={false} className="font-medium text-brand underline underline-offset-2">
          {isListing ? "Meet our AI contributors" : "See how our editorial team works"}
        </Link>
        .
      </p>
    </aside>
  );
}
