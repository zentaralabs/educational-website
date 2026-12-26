import { LegalPage } from "@/components/site/LegalPage";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "About Where To Apply",
  description:
    "Why this site exists, how content is fact-checked, and who writes it.",
  path: "/about",
  type: "website",
});

export default function AboutPage() {
  return (
    <LegalPage title="About Where To Apply" updated="December 26, 2026">
      <JsonLd data={breadcrumbJsonLd([{ label: "Home", href: "/" }, { label: "About" }])} />
      <p>
        Where To Apply exists because application deadlines, requirements,
        and costs for studying abroad are scattered across hundreds of
        university websites, each formatted differently and each easy to
        miss a change on. We aggregate that information into one place,
        structured and updated as sources are checked, so applicants and families can plan
        without hunting through a dozen admissions portals.
      </p>

      <h2>Who runs this site</h2>
      <p>
        Where To Apply is maintained by Roman Lama, working from
        Nepal. It is an independent project, not a migration agency or an
        education agent, and it does not place students or take placement
        commissions from any university. It began as a way to keep track of the
        deadline, cost, and requirement details that are scattered across dozens
        of university and government pages, and we prioritise checking important figures against official sources.
      </p>

      <h2>How we fact-check</h2>
      <p>
        We prioritise official university, application-platform and government
        sources for deadlines, tuition and entry requirements. Where available,
        we show source links and verification dates so you can check the
        original information. Our broader course catalogue includes indicative
        records that have not all been individually verified; confirm details
        with the provider before relying on them. Our{" "}
        <a href="/editorial-policy">editorial policy</a> has the full process,
        the <a href="/methodology">methodology page</a> covers the dataset and
        its sources, and the <a href="/disclaimer">disclaimer</a> covers what
        that does and doesn&rsquo;t guarantee.
      </p>

      <h2>Narrative content</h2>
      <p>
        We use AI-assisted research, drafting and editing. Our editorial
        process prioritises primary-source checks, practical comparisons and
        clear explanations of uncertainty. AI-assisted text is not presented as
        firsthand experience or professional advice.
      </p>

      <h2>How this site is funded</h2>
      <p>
        Where To Apply is seeking sustainable funding, including Google
        AdSense approval. We are not currently serving display ads. If we
        introduce advertising or referral links, we will disclose them where
        applicable. Paid relationships must not determine which universities,
        scholarships or programmes are included, described or ranked.
        Listing a provider or programme is not an endorsement.
      </p>
    </LegalPage>
  );
}
