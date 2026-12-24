const courses = [
  { name: "Diploma of Hospitality Management", dates: "1 Feb 2027", campus: "Footscray Nicholson", href: "https://www.vu.edu.au/courses/diploma-of-hospitality-management-sit50422/international" },
  { name: "Diploma of Building and Construction (Building)", dates: "27 Jan · 12 Jul 2027", campus: "Sunshine", href: "https://www.vu.edu.au/courses/diploma-of-building-and-construction-building-cpc50220/international" },
];

export function VuPolytechnicDates() {
  return (
    <div className="space-y-4 font-body">
      <div className="rounded-lg border border-line bg-mist/40 p-4">
        <p className="font-semibold text-ink">Application dates vary by course</p>
        <p className="mt-1 text-sm text-slate">We could not verify a common closing date for international TAFE applications. Confirm the deadline for your chosen course with VU.</p>
      </div>
      <h3 className="font-semibold text-ink">Examples of published 2027 course starts</h3>
      <div className="overflow-hidden rounded-lg border border-line">
        {courses.map((course) => (
          <div key={course.href} className="grid gap-2 px-4 py-4 odd:bg-mist/40 even:bg-paper sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] sm:gap-5">
            <div>
              <a href={course.href} className="font-semibold text-status-open underline underline-offset-2">{course.name}</a>
              <p className="mt-1 text-xs text-slate">{course.campus}</p>
            </div>
            <div>
              <p className="font-utility text-sm font-semibold text-ink">{course.dates}</p>
              <p className="mt-1 text-xs text-slate">Start date, not deadline</p>
            </div>
          </div>
        ))}
      </div>
      <ol className="space-y-4">
        {[
          ["Choose your course", "Open the international course page and confirm the intake and campus."],
          ["Confirm the application deadline", "Places may fill early. Ask VU if a closing date is not listed."],
          ["Prepare your application", "Check entry requirements, documents and visa preparation time."],
        ].map(([title, text], i) => (
          <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-3">
            <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-brand font-utility text-sm font-semibold text-paper">{i + 1}</span>
            <div><p className="font-semibold text-ink">{title}</p><p className="mt-1 text-sm text-slate">{text}</p></div>
          </li>
        ))}
      </ol>
      <a className="inline-block rounded-lg bg-status-open px-4 py-2.5 text-sm font-semibold text-paper" href="https://www.vu.edu.au/apply-to-study/how-to-apply/international-applicants">Official international application instructions →</a>
      <p className="text-xs text-slate">Official VU international course pages checked 24 December 2026. Dates and availability can change.</p>
    </div>
  );
}
