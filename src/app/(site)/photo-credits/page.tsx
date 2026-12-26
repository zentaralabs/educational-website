import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { pageMetadata } from "@/lib/page-metadata";
import { PHOTO_CREDITS } from "@/lib/photo-credits";

export const metadata = pageMetadata({
  title: "Photo credits",
  description: "Photographers, source links and licences for photographs used on Where To Apply.",
  path: "/photo-credits",
  type: "website",
  robots: { index: false, follow: true },
});

export default function PhotoCreditsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Photo credits" }]} />
      <h1 className="page-title">Photo credits</h1>
      <p className="mt-3 text-slate">We credit the photographers whose work appears on this website. Stock images are illustrative and do not imply endorsement or represent specific university campuses or customers.</p>
      <div className="mt-6 space-y-4">
        {Object.entries(PHOTO_CREDITS).map(([id, photo]) => (
          <section key={id} id={id} className="scroll-mt-6 rounded-xl border border-line p-5">
            <h2 className="font-display text-lg font-semibold text-ink">{photo.title}</h2>
            <dl className="mt-3 space-y-2 text-sm text-slate">
              <div><dt className="font-semibold text-ink">Photographer</dt><dd>{photo.creator}</dd></div>
              <div><dt className="font-semibold text-ink">Source</dt><dd><a href={photo.source} className="text-brand underline underline-offset-2">Original photograph</a></dd></div>
              <div><dt className="font-semibold text-ink">Licence</dt><dd><a href={photo.licenseUrl} className="text-brand underline underline-offset-2">{photo.license}</a></dd></div>
              <div><dt className="font-semibold text-ink">Changes</dt><dd>{photo.changes}</dd></div>
              <div><dt className="font-semibold text-ink">Context</dt><dd>{photo.context}</dd></div>
            </dl>
          </section>
        ))}
      </div>
    </main>
  );
}
