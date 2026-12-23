import { notFound } from "next/navigation";
import { occupationMetadata, renderOccupationDetail } from "../../_detail";

export const revalidate = 3600;

// The existing public ?page=N links are rewritten here so valid pagination
// variants can also use ISR. Canonicals and pagination links stay unchanged.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; page: string }> };

function parsePage(page: string): number {
  if (!/^(?:[2-9]|[1-9][0-9])$/.test(page)) notFound();
  return Number(page);
}

export async function generateMetadata({ params }: Props) {
  const { slug, page } = await params;
  return occupationMetadata(slug, parsePage(page));
}

export default async function OccupationPaginationPage({ params }: Props) {
  const { slug, page } = await params;
  return renderOccupationDetail(slug, parsePage(page));
}
