import { LegalPage } from "@/components/site/LegalPage";
import { EDITORIAL_AI_CONTRIBUTORS, EDITORIAL_PUBLISHER } from "@/lib/editorial-team";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "Editorial Policy",
  description:
    "How this site sources facts, verifies them, handles corrections, uses AI assistance, and keeps advertising separate from editorial.",
  path: "/editorial-policy",
  type: "website",
});

export default function EditorialPolicyPage() {
  return (
    <LegalPage title="Editorial Policy" updated="December 26, 2026">
      <p>
        This page sets out how the content on Where To Apply is produced and
        maintained. We aim to link important facts to official sources and
        verification dates. We use AI-assisted editorial tools, and advertising
        has no say in what appears.
      </p>

      <h2>What counts as a fact here</h2>
      <p>
        Deadlines, tuition figures, application fees, entry requirements,
        English-test minimums, scholarship values, visa costs, and points-test
        values require particular care. Verification work prioritises official
        university admissions and fees pages, application platforms, and
        government sources such as the Department of Home Affairs. We aim to
        show sources and dates where available. Individually checked figures
        are different from indicative catalogue entries, which may contain
        incomplete or outdated details. The <a href="/methodology">methodology page</a> lists the
        dataset&rsquo;s coverage and the source used for each type of figure.
      </p>

      <h2>Why the dates matter</h2>
      <p>
        Most of these numbers change at least once a year. A
        &ldquo;last verified&rdquo; date records a previous check, not a
        guarantee that the figure remains current or that every fact on the page
        has been verified. We prioritise re-checking fast-moving pages,
        especially visa costs and financial requirements, when changes are
        announced. Confirm important details with the university or the Department
        before relying on them.
      </p>

      <h2>Guides and write-ups</h2>
      <p>
        We use AI assistance to research, draft, and edit guides, university
        profiles and subject pages. Our editorial process prioritises checking
        claims against primary sources, identifying uncertainty, and adding
        practical comparisons that help students make decisions. AI-assisted
        work is not presented as personal experience or professional advice.
        Firsthand accounts are attributed only to actual contributors. We do
        not publish large batches of generic content to manipulate search rankings. Analysis posts in the
        &ldquo;What we&rsquo;re watching&rdquo; category are labelled as
        estimates and state how confident we are.
      </p>

      <h2 id="editorial-team" className="scroll-mt-24">Our AI-assisted editorial team</h2>
      <p>
        Roman Lama maintains Where To Apply. We use the names below for AI
        assistants that help with different tasks across the project. These are
        AI roles, not separate human staff or professional advisers.
      </p>
      <ul>
        {EDITORIAL_AI_CONTRIBUTORS.map(({ name, role }) => (
          <li key={name}><strong>{name} (AI):</strong> {role}.</li>
        ))}
      </ul>
      <p>
        {EDITORIAL_PUBLISHER} is our institutional publisher credit, not a
        replacement for an original article byline.
      </p>
      <p>
        This is a description of our site-wide workflow, not a record of who
        authored, reviewed or verified a particular article. Article bylines
        and any named reviewers reflect the contributor information recorded
        for that article. A list of AI assistants is not evidence that an
        individual article has been checked. For important decisions, consult
        the original official sources.
      </p>

      <h2>Corrections</h2>
      <p>
        If something is wrong, email{" "}
        <a href="mailto:admin@wheretoapply.xyz">admin@wheretoapply.xyz</a> with
        the page URL, what is incorrect, and a source if you have one. Factual
        errors are fixed as soon as they are confirmed, and the
        &ldquo;last verified&rdquo; date is updated when we re-check the page.
      </p>

      <h2>Independence and advertising</h2>
      <p>
        Where To Apply is independent and is not a migration agency or an
        education agent. It does not place students or receive placement
        commissions. We are seeking sustainable funding, including AdSense approval, and
        do not currently serve display ads. Any future advertising or referral
        links will be disclosed where applicable. Paid relationships must not
        affect whether something is included, how it is described, or where it
        ranks. A
        university, program, or scholarship appearing here is not an
        endorsement. See the <a href="/about">about page</a> and{" "}
        <a href="/disclaimer">disclaimer</a> for more.
      </p>

      <h2>What this site does not do</h2>
      <p>
        We do not give personalised admissions, financial, or immigration
        advice, and nothing here is a substitute for a university&rsquo;s
        admissions office, a licensed financial adviser, or a registered
        migration agent. See the <a href="/disclaimer">disclaimer</a>.
      </p>
    </LegalPage>
  );
}
