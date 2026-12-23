type Jump = { id: string; label: string };

/** Real fragment links: no client JavaScript or route prefetch. Callers list
 * only sections they actually render and keep existing public fragments. */
export function PageJumpLinks({ items }: { items: (Jump | false | null | undefined)[] }) {
  const links = items.filter((item): item is Jump => Boolean(item));
  if (links.length < 2) return null;

  return (
    <nav aria-label="On this page" className="mt-4 rounded-xl border border-line bg-paper px-4 py-3">
      <p className="mb-1 font-body text-xs font-semibold tracking-wide text-slate uppercase">On this page</p>
      <ul className="flex flex-wrap gap-x-2 gap-y-1">
        {links.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} className="inline-flex min-h-10 items-center rounded-lg bg-mist px-3 py-1.5 font-body text-sm font-medium text-ink hover:underline underline-offset-4">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
