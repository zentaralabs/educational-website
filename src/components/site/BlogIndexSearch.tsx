"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { BlogListDates } from "@/components/site/BlogListDates";
import { EDITORIAL_PUBLISHER } from "@/lib/editorial-team";

type SearchPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  tags: string[] | null;
  published_at: string | null;
  last_verified_at: string | null;
};

/**
 * Wraps the server-rendered /blog list. With an empty box it shows the
 * default view untouched (children). Once the reader types, it hides that
 * and shows a flat, newest-first list of matching posts. Pure progressive
 * enhancement: no JS means the normal list still works.
 */
export function BlogIndexSearch({
  posts,
  children,
}: {
  posts: SearchPost[];
  children: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!q) return [];
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.excerpt ?? "").toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.replace(/-/g, " ").toLowerCase().includes(q)),
    );
  }, [posts, q]);

  return (
    <div>
      <label className="relative mt-4 block">
        <span className="sr-only">Search the blog</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the blog"
          className="min-h-11 w-full rounded-lg border border-line bg-paper px-4 py-2.5 font-body text-sm text-ink placeholder:text-slate focus-visible:outline-2 focus-visible:outline-status-open"
        />
      </label>

      {q ? (
        <div className="mt-5">
          <p className="mb-3 font-body text-sm text-slate">
            {matches.length === 0
              ? `No posts match "${query.trim()}".`
              : `${matches.length} ${matches.length === 1 ? "post" : "posts"} matching "${query.trim()}"`}
          </p>
          <ul className="flex flex-col gap-3">
            {matches.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/blog/${p.slug}`}
                  prefetch={false}
                  className="group flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-status-open/60"
                >
                  <span className="font-body text-base leading-snug font-semibold text-ink group-hover:underline break-words">
                    {p.title}
                  </span>
                  <span className="font-body text-sm font-semibold text-ink">
                    <span className="font-normal text-slate">Published by </span>{EDITORIAL_PUBLISHER}
                  </span>
                  <BlogListDates published={p.published_at} checked={p.last_verified_at} />
                  {p.excerpt && (
                    <span className="font-body text-sm text-slate">{p.excerpt}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
