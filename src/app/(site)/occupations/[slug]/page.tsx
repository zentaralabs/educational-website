import { occupationMetadata, renderOccupationDetail } from "./_detail";

export const revalidate = 3600;

// On-demand ISR, rather than prerendering hundreds of occupations on every
// deployment. Do not read searchParams here: that would force dynamic HTML.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return occupationMetadata(slug);
}

export default async function OccupationDetailPage({ params }: Props) {
  const { slug } = await params;
  return renderOccupationDetail(slug);
}
