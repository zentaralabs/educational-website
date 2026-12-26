function shortDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Publication and recorded content-review dates are independent. Never infer
 * a review from the original publication or an administrative update. */
export function BlogListDates({ published, checked }: {
  published?: string | null;
  checked?: string | null;
}) {
  const publishedLabel = shortDate(published);
  const checkedLabel = shortDate(checked);
  return (
    <span className="mt-1 flex min-w-0 flex-wrap gap-x-3 gap-y-1 font-body text-xs text-slate">
      {published && publishedLabel && <span>Published <time dateTime={published}>{publishedLabel}</time></span>}
      {checked && checkedLabel ? (
        <span>Last checked <time dateTime={checked}>{checkedLabel}</time></span>
      ) : (
        <span>No check date recorded</span>
      )}
    </span>
  );
}
