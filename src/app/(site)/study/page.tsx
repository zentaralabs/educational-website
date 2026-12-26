import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/site/icons";
import { StudyMigrationCaution } from "@/components/site/StudyMigrationCaution";
import { listPublishedSubjects } from "@/lib/queries/public-subjects";
import { pageMetadata } from "@/lib/page-metadata";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { JsonLd } from "@/lib/json-ld";
import { ContextPhoto } from "@/components/site/ContextPhoto";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Study in Australia by Subject: Courses, Cost & Entry",
  description:
    "Explore catalogued Australian university courses by field, with course-level entry information, listed tuition and career considerations. Confirm current international availability with the provider.",
  path: "/study",
  type: "website",
});

// Editorial presentation, not rankings. Only currently returned catalogue
// subjects can be featured. The IT and health aliases select one card each.
const FEATURED_FIELDS = [
  { slugs: ["information-technology", "computer-science"], photo: "field-technology", description: "Explore computing, software and digital technology courses." },
  { slugs: ["engineering"], photo: "field-engineering", description: "Explore design, technical problem-solving and engineering disciplines." },
  { slugs: ["business"], photo: "field-business", description: "Explore business, management, accounting and finance courses." },
  { slugs: ["nursing-and-health-sciences", "nursing"], photo: "field-health", description: "Explore nursing, health sciences and related study options." },
] as const;

export default async function StudyIndexPage() {
  const subjects = await listPublishedSubjects();
  const featured = FEATURED_FIELDS.flatMap((field) => {
    const subject = field.slugs.flatMap((slug) => subjects.filter((s) => s.slug === slug))[0];
    return subject ? [{ ...field, subject }] : [];
  });
  const featuredSlugs = new Set(featured.map(({ subject }) => subject.slug));
  const otherSubjects = subjects.filter((subject) => !featuredSlugs.has(subject.slug));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Subjects" }];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={itemListJsonLd({
          name: "Fields of study at Australian universities",
          items: subjects.map((s) => ({ path: `/study/${s.slug}`, name: s.name })),
        })}
      />

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        Study by subject in Australia
      </h1>
      <div className="mt-3 flow-copy flow-lead">
        <p>
          Pick a field to explore catalogued programs and institutions, listed
          tuition, entry requirements and career options. Check current
          international availability with the provider.
        </p>
      </div>

      {featured.length > 0 && (
        <section aria-labelledby="featured-fields" className="mt-8">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="featured-fields" className="font-display text-xl font-semibold text-ink">Explore Australian courses by field of study</h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {otherSubjects.length > 0 && <a href="#other-fields" className="text-sm font-semibold text-brand underline underline-offset-2">Other fields ↓</a>}
              <p className="text-xs text-slate">Illustrative photos · <Link prefetch={false} href="/photo-credits" className="underline underline-offset-2">Photo credits</Link></p>
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {featured.map(({ subject, photo, description }) => (
              <li key={subject.slug}>
                <Link prefetch={false} href={`/study/${subject.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper hover:border-status-open/50 focus-visible:outline-2 focus-visible:outline-brand">
                  {/* The title already names the linked subject; photos are decorative. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/${photo}-384.webp`}
                    srcSet={`/photos/${photo}-384.webp 384w, /photos/${photo}-640.webp 640w`}
                    sizes="(min-width:768px) 352px, (min-width:640px) calc((100vw - 4rem) / 2), calc(100vw - 3rem)"
                    width={640} height={269} loading="lazy" decoding="async" fetchPriority="low" alt=""
                    className="aspect-[640/269] h-auto w-full object-cover" />
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <h3 className="font-display text-lg leading-snug font-semibold text-ink group-hover:underline">{subject.name}</h3>
                    <p className="mt-1 flex-1 text-sm leading-relaxed text-slate">{description}</p>
                    <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-3 text-xs font-medium text-slate">
                      <span>{subject.programCount} catalogued program{subject.programCount === 1 ? "" : "s"}</span>
                      <span>{subject.universityCount} universit{subject.universityCount === 1 ? "y" : "ies"}</span>
                    </p>
                    <span className="mt-3 inline-flex items-center justify-between gap-2 font-semibold text-sm text-status-open">
                      Explore courses <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {otherSubjects.length > 0 && (
        <section aria-labelledby="other-fields" className="mt-8">
          <h2 id="other-fields" className="mb-3 scroll-mt-6 font-display text-xl font-semibold text-ink">{featured.length ? "Other fields of study" : "Fields of study"}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {otherSubjects.map((s) => (
              <li key={s.slug}>
                <Link prefetch={false} href={`/study/${s.slug}`} className="card card-hover group flex h-full flex-col gap-1.5 p-5 focus-visible:outline-2 focus-visible:outline-brand">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-display text-lg font-semibold text-ink group-hover:underline">{s.name}</span>
                    <ArrowUpRightIcon className="mt-1 h-4 w-4 flex-shrink-0 text-slate transition-colors duration-150 group-hover:text-status-open" />
                  </span>
                  <span className="flex flex-wrap gap-x-3 gap-y-0.5 font-utility text-xs text-slate">
                    <span>{s.programCount} program{s.programCount === 1 ? "" : "s"}</span>
                    <span>{s.universityCount} universit{s.universityCount === 1 ? "y" : "ies"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-8 grid gap-5 md:grid-cols-[minmax(0,1fr)_15rem]">
        <ContextPhoto prefix="campus-books"
          sizes="(min-width:768px) 240px, (max-width:368px) calc(100vw - 3rem), 320px"
          className="w-full max-w-xs self-start md:col-start-2 md:row-start-1" />
        <div className="flow-copy flow-lead md:col-start-1 md:row-start-1">
        <p>
          Choose a subject that fits your interests and career goals. Course
          duration, tuition, English requirements, accreditation and admission
          criteria vary by provider and qualification.
        </p>
        <StudyMigrationCaution />
        <p>
          Each subject page brings course information together so you can explore fields
          before you compare institutions, then links the guides that go deeper:
          how the{" "}
          <Link
            href="/guides/how-the-australian-points-test-works"
            className="font-medium text-status-open underline underline-offset-2"
          >
            points test
          </Link>{" "}
          works, and how to get a{" "}
          <Link
            href="/guides/getting-a-skills-assessment-in-australia"
            className="font-medium text-status-open underline underline-offset-2"
          >
            skills assessment
          </Link>
          .
        </p>
        </div>
      </div>
    </main>
  );
}
