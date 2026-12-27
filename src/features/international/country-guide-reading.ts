// Presentation only. Every editorial marker is tied to the opening of a checked source paragraph.
// If source copy changes and a marker no longer matches, preserve the complete original paragraph.
export type ReadingSection = "applying" | "visaNote" | "credentials" | "pathways";
export type ReadingRow = { prefix: string; label: string | null; markers: string[] };
const layouts: Record<string, Partial<Record<ReadingSection, (ReadingRow | null)[]>>> = {
  "india": {
    applying: [
      {"prefix": "Apply through the university's own international application portal, o", "label": "Application route", "markers": []},
      {"prefix": "Deadlines can fall earlier for Indian applicants. The University of We", "label": "Earlier application deadlines", "markers": []},
      {"prefix": "Most universities assess applications on a rolling basis and run Febru", "label": "Intakes and course search", "markers": []},
      {"prefix": "India's education-consultancy sector is large and only partly regulate", "label": "Choosing an education agent", "markers": ["In 2024, a Chandigarh-based agency", "Before you pay anyone, confirm"]},
      {"prefix": "The Australian High Commission in India warns against a specific set o", "label": "Official scam warnings", "markers": ["An agent working in Australia"]},
    ],
    visaNote: [
      {"prefix": "In January 2026 the Australian Government moved India to student-visa ", "label": null, "markers": ["Sector reporting at the time linked", "For your actual application"]},
      {"prefix": "Home Affairs does not publish one India-specific grant or refusal rate", "label": null, "markers": ["In its own figures", "On volume, in the 2025-26 program year", "India was, however"]},
      null,
    ],
  },
  "nepal": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Apply for the Ministry of Education, Science and Technology No Objecti", "label": "NOC documents and bank remittance", "markers": ["The official portal lists citizenship", "Nepal Rastra Bank requires"]},
      {"prefix": "Deadlines are earlier at universities that apply their higher-scrutiny", "label": "Intake deadlines", "markers": []},
      {"prefix": "Nepal's education-consultancy sector is only loosely licensed, and tha", "label": "Check your education consultancy", "markers": ["Of the roughly 5,000 consultancies", "In May 2026 the Kathmandu", "Before you pay anyone"]},
      {"prefix": "The Australian Embassy in Nepal warns against a specific set of tactic", "label": "Official scam warnings", "markers": ["An agent working in Australia"]},
    ],
    visaNote: [
      null,
      {"prefix": "Home Affairs publishes student visa grant rates by citizenship and cli", "label": null, "markers": ["For Nepali citizens in Australia", "These are historical decisions"]},
      null,
    ],
    credentials: [
      {"prefix": "Undergraduate requirements depend on the exact school-leaving credenti", "label": null, "markers": ["A three-year bachelor from Nepal", "Southern Cross University’s prior-learning table", "Neither is a guarantee"]},
      null,
      null,
    ],
  },
  "pakistan": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Get your documents attested early. HEC attests university degrees and ", "label": "Document attestation", "markers": []},
      {"prefix": "Deadlines can be earlier for Pakistani applicants at universities that", "label": "Intake deadlines", "markers": []},
      {"prefix": "Pakistan's own regulators have flagged real fraud in the study-abroad ", "label": "Checking an education agent", "markers": ["In August 2026 the Higher Education Commission", "The Federal Investigation Agency", "Before you pay anyone"]},
      {"prefix": "The Australian High Commission in Islamabad runs a dedicated \"Visa Sca", "label": "Official scam warnings", "markers": ["Rely on the Department"]},
    ],
    visaNote: [
      {"prefix": "Pakistan is at student-visa Evidence Level 3, the highest tier under H", "label": null, "markers": ["Home Affairs calculates", "Unlike India, Nepal", "Home Affairs does not publish a specific date"]},
      {"prefix": "Home Affairs does not publish a Pakistan-specific grant or refusal rat", "label": null, "markers": ["What Home Affairs does publish"]},
      null,
    ],
  },
  "china": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Expect to provide a verification report for your academic records from", "label": "Verify academic records", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
      {"prefix": "China's agent industry for Australian education is large, mature, and ", "label": "Choosing an education agent", "markers": ["Trade-press research identified", "Roughly seven in ten", "Confirm any agent"]},
      {"prefix": "The scam pattern that is well documented for Chinese students in Austr", "label": "Phone and impersonation scams", "markers": ["Australia's National Anti-Scam Centre", "In the most recent figures", "If anyone calls claiming"]},
      {"prefix": "A related but separate integrity issue is contract cheating. From 2019", "label": "Academic integrity", "markers": ["From 2019", "Providing or advertising"]},
    ],
    visaNote: [
      {"prefix": "Home Affairs calculates a country's evidence level from a weighted ind", "label": null, "markers": ["Home Affairs does not publish", "Trade press (The PIE News)", "These reports describe", "Use Home Affairs’ document checklist"]},
      {"prefix": "Home Affairs' most recent quarterly program report (to 31 December 202", "label": null, "markers": ["Despite that decline", "Grant rates for Chinese applicants"]},
      null,
      {"prefix": "China's post-study work pathway looks different from the South Asian m", "label": null, "markers": ["In the same reporting period", "Home Affairs does not publish the reasons", "Treat the 485 visa"]},
    ],
  },
  "vietnam": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your transcripts and completion certificates ", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
      {"prefix": "Vietnam's Ministry of Education and Training has put the number of stu", "label": "Education agents and scam warnings", "markers": ["The Australian Embassy in Hanoi", "Those warnings are about"]},
    ],
    visaNote: [
      {"prefix": "Home Affairs calculates a country's evidence level from a weighted ind", "label": null, "markers": ["A score below 1.0", "Vietnam sits within"]},
      {"prefix": "Home Affairs' most recent quarterly program report (to 31 December 202", "label": null, "markers": ["Vietnam was also", "Grant rates for Vietnamese applicants"]},
      null,
    ],
  },
  "bangladesh": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified academic transcripts and certificates ready. Universiti", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
      {"prefix": "Bangladesh has no dedicated licensing authority for education and migr", "label": "Choosing an education agent", "markers": []},
      {"prefix": "The Australian High Commission in Dhaka lists specific warning signs: ", "label": "Official scam warnings", "markers": []},
    ],
    visaNote: [
      {"prefix": "In January 2026 the Australian Government moved Bangladesh to student-", "label": null, "markers": ["Home Affairs calculates", "A Home Affairs spokesperson", "You now need to provide"]},
      {"prefix": "Home Affairs does not publish one Bangladesh-specific grant or refusal", "label": null, "markers": ["In its own figures", "On volume,", "Bangladesh was also"]},
      null,
    ],
  },
  "sri-lanka": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified transcripts and certificates ready, with translations w", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
    visaNote: [
      {"prefix": "Sri Lanka is at student-visa Evidence Level 2, having moved up from Le", "label": null, "markers": ["Home Affairs sets evidence levels", "Sri Lanka's index crossed", "In practice this means"]},
      {"prefix": "Home Affairs' own student visa program report puts Sri Lankan volumes ", "label": null, "markers": ["In the six months", "The onshore grant rate", "Sri Lankan media later"]},
      {"prefix": "Where Sri Lankan applications run into trouble it is usually over sour", "label": null, "markers": ["Sri Lanka's exchange controls", "The Central Bank of Sri Lanka", "Send fees and living costs"]},
    ],
  },
  "indonesia": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have legalised copies of your ijazah and transcript ready, with certif", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
    visaNote: [
      {"prefix": "Indonesia is at student-visa Evidence Level 2, having moved up from Le", "label": null, "markers": ["Home Affairs sets evidence levels", "Home Affairs' own evidence-levels", "Either way,", "Be ready to show"]},
      {"prefix": "Home Affairs' own student visa program report puts Indonesian volumes ", "label": null, "markers": ["In the six months", "Applications from students", "The onshore grant rate", "The offshore grant rate", "Indonesia was also"]},
      null,
      {"prefix": "Indonesia does not have anything like the organised education-agent fr", "label": null, "markers": ["The Australian Embassy in Jakarta", "It advises using only", "The clearest documented Indonesian scam wave", "That is not the student visa route"]},
    ],
  },
  "philippines": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified true copies of your transcript of records and diploma r", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
      {"prefix": "The Philippines runs one of the world's most institutionalised systems", "label": "Overseas recruitment safeguards", "markers": ["The Department of Migrant Workers", "Most of that activity", "CHED has separately"]},
      {"prefix": "The Australian Embassy in Manila runs a dedicated \"Stay safe from visa", "label": "Official scam warnings", "markers": ["It states that", "It tells applicants"]},
    ],
    visaNote: [
      {"prefix": "The Philippines is at student-visa Evidence Level 3, the highest tier ", "label": null, "markers": ["Home Affairs calculates", "Trade reporting on Home Affairs", "Unlike India, Nepal", "Home Affairs does not publish a specific date"]},
      {"prefix": "Home Affairs does not publish one Philippines-specific grant or refusa", "label": null, "markers": ["In the October to December", "On volume,", "The Philippines was also"]},
      null,
    ],
  },
  "thailand": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified transcripts and your degree certificate ready, with cer", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
      {"prefix": "There is little public reporting of an Australia-specific student-visa", "label": "Official scam warnings", "markers": ["The Australian Embassy in Bangkok's", "Treat that as routine"]},
    ],
    visaNote: [
      {"prefix": "Home Affairs calculates a country's evidence level from a weighted ind", "label": null, "markers": ["A score below 1.0", "Home Affairs does not publish", "Check the Document Checklist Tool"]},
      {"prefix": "Home Affairs' most recent quarterly program report (to 31 December 202", "label": null, "markers": ["Applications lodged in Australia", "Thailand did not appear", "You should still be ready"]},
      null,
    ],
  },
  "cambodia": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your Bac II certificate, transcripts, and deg", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "malaysia": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Several Australian universities run campuses or partner programs in Ma", "label": "Local campuses and partner programs", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
    pathways: [
      {"prefix": "A genuine number of Malaysian students start their Australian degree w", "label": null, "markers": ["Monash University, Curtin University", "You can complete"]},
      {"prefix": "Separately, twinning arrangements at Malaysian colleges let you start ", "label": null, "markers": ["These are a separate"]},
      null,
    ],
  },
  "bhutan": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your class 12 marksheet and any degree transc", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Plan the foreign-exchange side early. Moving tuition and living funds ", "label": "Foreign exchange and payments", "markers": []},
    ],
  },
  "myanmar": {
    applying: [
      {"prefix": "Ask the university whether you can apply directly or should use an aut", "label": "Application route", "markers": []},
      {"prefix": "Translate non-English visa documents into English. Home Affairs requir", "label": "Document translations", "markers": []},
      {"prefix": "Verify the exact course intake and closing date. Apply before the dead", "label": "Intake deadlines", "markers": []},
    ],
    visaNote: [
      null,
      null,
      null,
      {"prefix": "Australia's Myanmar sanctions target designated persons and entities; ", "label": null, "markers": ["Myanmar's foreign exchange controls", "Ask an authorised bank", "Keep payment receipts"]},
    ],
  },
  "mongolia": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your school leaving certificate and degree tr", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "colombia": {
    applying: [
      {"prefix": "For a university degree, apply through the university's international ", "label": "University applications", "markers": []},
      {"prefix": "For English (ELICOS) or vocational (VET) courses, you usually apply th", "label": "English and vocational courses", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "brazil": {
    applying: [
      {"prefix": "For a university degree, apply through the university's international ", "label": "University applications", "markers": []},
      {"prefix": "For English (ELICOS) or vocational (VET) courses, you usually apply th", "label": "English and vocational courses", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "kenya": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your KCSE certificate and degree transcripts ", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "nigeria": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "Have certified copies of your WASSCE or NECO result and degree transcr", "label": "Prepare academic documents", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "south-korea": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "For undergraduate entry, a Korean high school diploma on its own usual", "label": "High school and entry pathways", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "japan": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "For undergraduate entry, a Japanese Upper Secondary School Certificate", "label": "High school and entry pathways", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "taiwan": {
    applying: [
      {"prefix": "Apply through the university's international portal or an authorised a", "label": "Application route", "markers": []},
      {"prefix": "For undergraduate entry, a Taiwanese senior high school diploma usuall", "label": "High school and entry pathways", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
  "hong-kong": {
    applying: [
      {"prefix": "Apply through the university's international portal, through a school ", "label": "Application route", "markers": []},
      {"prefix": "The Hong Kong Diploma of Secondary Education is accepted for direct en", "label": "High school and entry requirements", "markers": []},
      {"prefix": "Most universities run February and July intakes and assess on a rollin", "label": "Intake deadlines", "markers": []},
    ],
  },
};

export function readingRow(slug: string, section: ReadingSection, index: number, paragraph: string) {
  const row = layouts[slug]?.[section]?.[index];
  if (!row || !paragraph.startsWith(row.prefix)) return { label: null, pieces: [paragraph] };
  const pieces: string[] = [];
  let start = 0;
  for (const marker of row.markers) {
    const end = paragraph.indexOf(marker, start);
    if (end <= start || paragraph.slice(end - 2, end) !== ". ") return { label: null, pieces: [paragraph] };
    pieces.push(paragraph.slice(start, end).trim());
    start = end;
  }
  pieces.push(paragraph.slice(start).trim());
  if (pieces.join(" ") !== paragraph) return { label: null, pieces: [paragraph] };
  return { label: row.label, pieces };
}
