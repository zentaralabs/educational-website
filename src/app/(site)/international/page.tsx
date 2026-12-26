import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ORIGIN_COUNTRIES } from "@/lib/origin-countries";
import { pageMetadata } from "@/lib/page-metadata";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { JsonLd } from "@/lib/json-ld";
import { CountryDirectory } from "@/features/international/CountryDirectory";
import { PHOTO_CREDITS } from "@/lib/photo-credits";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Study in Australia by Country: Nepal, India & More",
  description:
    "Country-by-country guides to applying to Australian universities: what a year costs, how the application and student visa work, and what is different for applicants from each country.",
  path: "/international",
  type: "website",
});

export default function InternationalHubPage() {
  const countries = Object.values(ORIGIN_COUNTRIES).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "By country" },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={itemListJsonLd({
          name: "Applying to Australian universities, by country of origin",
          items: countries.map((c) => ({
            path: `/international/${c.slug}`,
            name: `Study in Australia from ${c.name}`,
          })),
        })}
      />

      <Breadcrumbs items={breadcrumbs} />

      <section aria-labelledby="country-hub-title" className="mt-4 grid items-center gap-5 overflow-hidden rounded-2xl border border-line bg-mist/35 p-5 sm:p-7 md:grid-cols-[1.1fr_0.9fr] lg:gap-9 lg:p-9">
        <div>
          <p className="font-utility text-xs font-semibold uppercase tracking-wide text-status-open">Country-specific application guidance</p>
          <h1 id="country-hub-title" className="mt-3 max-w-xl font-display text-[2rem] leading-[1.12] font-semibold tracking-tight text-ink text-balance sm:text-[2.65rem]">
            Study in Australia from your country
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate sm:text-base">
            Find guidance on university applications, qualifications, English requirements, costs and student visas for your country.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-status-open">
            <span>✓ {countries.length} country guides</span>
            <span>✓ Entry, costs &amp; visas</span>
          </div>
        </div>
        <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-mist">
          {/* Pre-encoded local WebP; existing licensed image and credits. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/photos/student-library-384.webp" srcSet="/photos/student-library-384.webp 384w, /photos/student-library-768.webp 768w" sizes="(min-width: 768px) 460px, (min-width: 640px) 600px, 100vw" width={768} height={432} alt={PHOTO_CREDITS["student-library"].alt} className="aspect-[16/6] w-full object-cover sm:aspect-video" decoding="async" />
        </div>
      </section>

      <CountryDirectory countries={countries.map(({ slug, name, code }) => ({
        slug, name, code,
      }))} />

      <section aria-labelledby="other-resources" className="mt-9 rounded-2xl border border-line bg-mist/35 p-5 sm:p-6">
        <h2 id="other-resources" className="font-display text-xl font-semibold text-ink">Can&apos;t find your country?</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate">More country guides are being added. Start with these general resources for all applicants.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { href: "/guides", title: "How-to guides", detail: "Plan your application step by step." },
            { href: "/visas/student-500", title: "Student visa guide", detail: "Understand the subclass 500 visa." },
            { href: "/cost-calculator", title: "Study cost calculator", detail: "Estimate tuition and living costs." },
          ].map((resource) => (
            <Link key={resource.href} href={resource.href} prefetch={false} className="group rounded-xl border border-line bg-paper p-4 transition-colors hover:border-status-open/60">
              <span className="flex items-center justify-between gap-2 font-semibold text-ink group-hover:underline">{resource.title}<span aria-hidden="true" className="text-status-open">→</span></span>
              <span className="mt-1 block text-sm text-slate">{resource.detail}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
