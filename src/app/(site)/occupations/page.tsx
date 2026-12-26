import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { OccupationFinder } from "@/components/site/OccupationFinder";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { WhyTrust } from "@/components/site/WhyTrust";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { listPublishedOccupations } from "@/lib/queries/public-occupations";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Skilled Occupations: Which Degree Leads to Which Job & Visa",
  description:
    "Every occupation we track for Australian skilled migration: ANZSCO code, MLTSSL/STSOL/ROL/CSOL list status, assessing authority, and the real university degrees that lead to it.",
  path: "/occupations",
  type: "website",
});

export default async function OccupationsIndexPage() {
  const occupations = await listPublishedOccupations();

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Occupations" }];

  return (
    <main className="mx-auto w-full max-w-7xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {occupations.length > 0 && (
        <JsonLd
          data={itemListJsonLd({
            name: "Skilled occupations for Australian migration, by degree pathway",
            items: occupations.map((o) => ({ path: `/occupations/${o.slug}`, name: o.name })),
          })}
        />
      )}

      <Breadcrumbs items={breadcrumbs} />

      <header className="rounded-2xl border border-line bg-mist/45 p-4 sm:p-7">
        <p className="mb-2 font-body text-xs font-semibold tracking-wide text-status-open uppercase">Work and career pathways</p>
        <h1 className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">Skilled occupations in Australia</h1>
        <p className="mt-3 max-w-3xl font-body text-sm leading-relaxed text-slate sm:text-base">
          Find an occupation by name or ANZSCO code. Its profile covers the assessing authority where available and published degree pathways.
        </p>
        <p className="mt-2 max-w-3xl font-body text-sm text-slate">
          List membership alone does not establish visa eligibility.{" "}
          <Link prefetch={false} href="/guides/skilled-occupation-lists-explained" className="text-brand underline underline-offset-2">
            Understand the lists
          </Link>
        </p>
      </header>

      <OccupationFinder rows={occupations.map((o) => ({
        slug: o.slug,
        name: o.name,
        anzscoCode: o.anzsco_code,
        summary: o.summary,
        mltssl: o.mltssl,
        stsol: o.stsol,
        rol: o.rol,
        csol: o.csol,
      }))} />

      <RelatedLinks
        className="mt-12 border-t border-ink/10 pt-6"
        heading="Related"
        items={[
          { href: "/guides/skilled-occupation-lists-explained", label: "MLTSSL, STSOL, CSOL and ROL explained" },
          { href: "/visas/points-calculator", label: "Estimate your skilled migration points" },
          { href: "/study", label: "Browse programs by subject" },
        ]}
      />

      <WhyTrust className="mt-10" />
    </main>
  );
}
