export type ChinaGuideLocale = "en" | "zh-CN";

export const CHINA_GUIDE_PATHS: Record<ChinaGuideLocale, string> = {
  en: "/international/china/planning-guide",
  "zh-CN": "/zh-cn/international/china/planning-guide",
};

/** Set from the sourced editorial review, not the build date. */
export const CHINA_GUIDE_LAST_VERIFIED = "2026-12-25";

type GuideLink = { label: string; href: string; lang?: string };
type GuideSection = {
  id: string;
  title: string;
  paragraphs: string[];
  links?: GuideLink[];
};
export type ChinaPlanningGuideCopy = {
  title: string;
  description: string;
  intro: string;
  stepsHeading: string;
  verifiedLabel: string;
  caveat: string;
  toolsHeading: string;
  sourcesHeading: string;
  sections: GuideSection[];
  links: GuideLink[];
  sources: GuideLink[];
};

const sourceUrls = {
  sydneyEntry: "https://www.sydney.edu.au/content/dam/corporate/documents/study/how-to-apply/international-admission-guide.pdf.coredownload.pdf",
  melbourneChina: "https://study.unimelb.edu.au/connect-with-us/international/china",
  sydneyDates: "https://www.sydney.edu.au/study/applying/application-dates.html",
  studyApply: "https://china.studyaustralia.gov.au/plan-your-studies/how-to-apply-to-study",
  chsi: "https://www.chsi.com.cn/en/help/notice.jsp",
  studyCosts: "https://china.studyaustralia.gov.au/life-in-australia/living-and-education-costs",
  costCalculator: "https://costofliving.studyaustralia.gov.au/",
  visa: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
  visaChanges: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/changes-to-student-visa-application-rules-500-590/what-you-need-to-do",
  checklist: "https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool",
  genuineStudent: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500/genuine-student-requirement",
  studyVisa: "https://china.studyaustralia.gov.au/plan-your-move/student-visa",
  scamwatch: "https://www.scamwatch.gov.au/types-of-scams/threat-scams/chinese-authority-scams",
} as const;

const sourcesEn: Record<keyof typeof sourceUrls, GuideLink> = {
  sydneyEntry: { label: "University of Sydney 2027 international admissions guide (PDF, pp. 60–61 and 69)", href: sourceUrls.sydneyEntry, lang: "en" },
  melbourneChina: { label: "University of Melbourne application information for China", href: sourceUrls.melbourneChina, lang: "en" },
  sydneyDates: { label: "University of Sydney application dates", href: sourceUrls.sydneyDates, lang: "en" },
  studyApply: { label: "Study Australia application guidance (Chinese)", href: sourceUrls.studyApply, lang: "zh-CN" },
  chsi: { label: "CHSI verification report delivery", href: sourceUrls.chsi, lang: "en" },
  studyCosts: { label: "Study Australia living and education costs (Chinese)", href: sourceUrls.studyCosts, lang: "zh-CN" },
  costCalculator: { label: "Official Study Australia cost calculator", href: sourceUrls.costCalculator, lang: "en" },
  visa: { label: "Home Affairs Student visa (subclass 500)", href: sourceUrls.visa, lang: "en" },
  visaChanges: { label: "Home Affairs October 2026 application location rules", href: sourceUrls.visaChanges, lang: "en" },
  checklist: { label: "Home Affairs document checklist", href: sourceUrls.checklist, lang: "en" },
  genuineStudent: { label: "Home Affairs Genuine Student requirement", href: sourceUrls.genuineStudent, lang: "en" },
  studyVisa: { label: "Study Australia student visa guidance (Chinese)", href: sourceUrls.studyVisa, lang: "zh-CN" },
  scamwatch: { label: "Scamwatch Chinese authority impersonation scams", href: sourceUrls.scamwatch, lang: "en" },
};

const sourcesZh: Record<keyof typeof sourceUrls, GuideLink> = {
  sydneyEntry: { label: "悉尼大学2027年国际学生招生指南（英文PDF，第60–61及69页）", href: sourceUrls.sydneyEntry, lang: "en" },
  melbourneChina: { label: "墨尔本大学中国学生申请说明（英文）", href: sourceUrls.melbourneChina, lang: "en" },
  sydneyDates: { label: "悉尼大学申请截止日期（英文）", href: sourceUrls.sydneyDates, lang: "en" },
  studyApply: { label: "Study Australia 澳大利亚留学官网申请指南（中文）", href: sourceUrls.studyApply, lang: "zh-CN" },
  chsi: { label: "学信网出国报告发送说明（英文）", href: sourceUrls.chsi, lang: "en" },
  studyCosts: { label: "Study Australia 澳大利亚生活和教育费用（中文）", href: sourceUrls.studyCosts, lang: "zh-CN" },
  costCalculator: { label: "Study Australia 官方生活费用计算器（英文）", href: sourceUrls.costCalculator, lang: "en" },
  visa: { label: "澳大利亚内政事务部500学生签证（英文）", href: sourceUrls.visa, lang: "en" },
  visaChanges: { label: "澳大利亚内政事务部2026年10月签证递交地点新规定（英文）", href: sourceUrls.visaChanges, lang: "en" },
  checklist: { label: "澳大利亚内政事务部签证文件清单工具（英文）", href: sourceUrls.checklist, lang: "en" },
  genuineStudent: { label: "澳大利亚内政事务部真实学生要求（英文）", href: sourceUrls.genuineStudent, lang: "en" },
  studyVisa: { label: "Study Australia 澳大利亚学生签证指南（中文）", href: sourceUrls.studyVisa, lang: "zh-CN" },
  scamwatch: { label: "澳大利亚反诈骗平台：冒充中国公检法及官方人员诈骗（英文）", href: sourceUrls.scamwatch, lang: "en" },
};

export const CHINA_GUIDE_COPY: Record<ChinaGuideLocale, ChinaPlanningGuideCopy> = {
  en: {
    title: "Studying in Australia in 2027: A Guide for Students from China",
    description: "Compare Gaokao entry pathways, 2027 deadlines, CHSI documents, family budgets and the Australian student visa.",
    intro: "For students in mainland China and their families planning university study in Australia. Start with eligibility, intake and affordability, then prepare admission and visa documents. Admission, a visa and employment after graduation are separate outcomes; none is guaranteed.",
    stepsHeading: "Six steps to plan your application",
    verifiedLabel: "Sources checked",
    caveat: "General study-planning information, not migration or financial advice. Use current official university and Australian government requirements before applying.",
    toolsHeading: "Planning tools and further guidance",
    sourcesHeading: "Official sources",
    sections: [
      {
        id: "gaokao",
        title: "Can I apply directly after Gaokao?",
        paragraphs: [
          "Universities and courses differ. Sydney accepts Gaokao: its 2027 international admissions guide gives indicative scores of 70% for Bachelor of Arts and 85% for Bachelor of Commerce. These are percentages of the province’s maximum Gaokao score, not its first-tier admission cutoff (70% of 750 is 525). Meeting the figure does not guarantee a place; English, prerequisites and availability still matter.",
          "Melbourne explicitly does not accept Gaokao for direct undergraduate entry. Standard high-school applicants can consider Trinity College Foundation Studies; recognised IB or A Levels may qualify for direct entry.",
        ],
        links: [sourcesEn.sydneyEntry, sourcesEn.melbourneChina],
      },
      {
        id: "intakes",
        title: "Plan your 2027 intake",
        paragraphs: [
          "An intake date is not an application deadline. Sydney’s standard international undergraduate Semester 2 deadline is 29 May 2027, with classes normally starting 2 August. Course exceptions and early capacity closures apply.",
          "If your 2027 Gaokao results are expected after the deadline, ask whether you can apply before results and provide them later; otherwise consider a later available intake. Confirm postgraduate coursework, research and scholarship deadlines separately.",
        ],
        links: [sourcesEn.sydneyDates],
      },
      {
        id: "documents",
        title: "Admission documents and CHSI",
        paragraphs: [
          "Undergraduate applicants typically prepare school completion records and transcripts plus relevant Gaokao or international qualifications. For a coursework master’s, prepare the bachelor completion and degree certificates and transcript; check grades, subject background, portfolio or experience requirements for the course.",
          "CHSI can provide and send verification reports for Gaokao, qualifications, degrees and transcripts. Confirm which report, language and delivery channel the university needs, and keep identity details consistent. Check university and visa English requirements separately. Apply directly or through a university-authorised agent as required.",
        ],
        links: [sourcesEn.studyApply, sourcesEn.chsi, sourcesEn.melbourneChina],
      },
      {
        id: "budget",
        title: "Build the family budget",
        paragraphs: [
          "Compare two or three courses in one currency: first-year and full-course tuition, housing, living costs, Overseas Student Health Cover (OSHC), visa charge, flights, bond and contingency. Use current provider quotes and course duration; count scholarships only once awarded.",
          "Visa financial minimums are not actual living costs. Allow room for exchange-rate movements and tuition increases, rather than relying on uncertain part-time income to pay tuition.",
        ],
        links: [sourcesEn.studyCosts, sourcesEn.costCalculator],
      },
      {
        id: "student-visa",
        title: "Student visa (subclass 500)",
        paragraphs: [
          "An offer is not a visa. After accepting the offer and arranging your Confirmation of Enrolment (CoE), check Home Affairs’ student visa requirements. Confirm CRICOS registration, a valid CoE, OSHC unless exempt, and use the document checklist for the passport country and provider to determine English, funds and other evidence.",
          "Since 2 October 2026, most applicants must be outside Australia both when applying and when the visa is granted. Only holders of eligible visas who meet a specific exemption can lodge an application from within Australia. Check the current rules for your circumstances.",
          "The Genuine Student (GS) requirement focuses on genuine study intent: explain the choice of course and provider, and its value to your future plans using truthful supporting evidence. Avoid copied visa statements and guaranteed-visa promises.",
        ],
        links: [sourcesEn.visa, sourcesEn.visaChanges, sourcesEn.checklist, sourcesEn.genuineStudent, sourcesEn.studyVisa],
      },
      {
        id: "family-checklist",
        title: "Final family checklist",
        paragraphs: [
          "Before paying, verify course name and code, entry requirements, deadlines, total costs, refund terms, accommodation and insurance. Use payment channels confirmed by the provider and check an agent’s university authorisation.",
          "If someone claiming to be police, consular or immigration officials threatens arrest or deportation and demands money, hang up and verify independently; stay in contact with family to guard against virtual-kidnapping scams.",
        ],
        links: [sourcesEn.scamwatch, sourcesEn.studyApply],
      },
    ],
    links: [
      { label: "Compare Australian universities", href: "/universities", lang: "en" },
      { label: "2027 university deadlines", href: "/deadlines", lang: "en" },
      { label: "Study cost calculator", href: "/cost-calculator", lang: "en" },
      { label: "Student visa guide", href: "/visas/student-500", lang: "en" },
    ],
    sources: Object.values(sourcesEn),
  },
  "zh-CN": {
    title: "2027澳大利亚留学指南：中国学生如何申请本科和硕士",
    description: "高考成绩能否直申澳洲本科？申请日期、学信网材料、留学预算和500学生签证，帮中国学生和家长做好规划。",
    intro: "本指南面向计划从中国大陆赴澳读大学的学生和家长。先确定课程是否接受你的学历、何时开学以及家庭是否负担得起，再准备申请与签证。录取、签证和毕业后就业是不同的环节，均不能保证。",
    stepsHeading: "六个步骤做好留学申请规划",
    verifiedLabel: "资料核对日期",
    caveat: "本页为一般性留学信息，不构成移民或财务建议。申请前请以大学和澳大利亚政府官方网站的最新规定为准。",
    toolsHeading: "留学规划工具及更多指南",
    sourcesHeading: "官方资料来源",
    sections: [
      {
        id: "gaokao",
        title: "高考后能直接申请澳洲本科吗？",
        paragraphs: [
          "各大学、各专业的要求不同。悉尼大学认可高考成绩；其2027年国际学生招生指南列出的文科学士（Bachelor of Arts）高考参考要求为70%，商科学士（Bachelor of Commerce）为85%。这里的百分比按考生所在省份高考满分计算，而不是一本线；例如满分750分时，70%对应525分。达到参考分数并不保证录取，还须满足英语、先修课程等要求及名额条件。",
          "墨尔本大学则明确不接受高考成绩直接申请本科；普通高中学生通常可考虑Trinity College预科，持认可的IB或A-Level学历者可能符合直申条件。",
        ],
        links: [sourcesZh.sydneyEntry, sourcesZh.melbourneChina],
      },
      {
        id: "intakes",
        title: "2027年入学时间怎么规划？",
        paragraphs: [
          "入学日期和申请截止日期不是一回事。以悉尼大学国际本科常规申请为例，2027年第二学期申请截止日为2027年5月29日，标准开学日为8月2日；部分专业截止时间不同，名额满后也可能提前关闭。",
          "如果预计高考成绩在截止日之后才能公布，提前向大学确认是否允许先申请、后补成绩，否则考虑下一个可申请的入学季。硕士及研究型课程需单独核对专业和奖学金截止日期。",
        ],
        links: [sourcesZh.sydneyDates],
      },
      {
        id: "documents",
        title: "本科、硕士申请材料与学信网",
        paragraphs: [
          "本科申请通常准备高中毕业证、成绩单及适用的高考或国际课程成绩。申请授课型硕士，准备本科毕业证、学位证及成绩单；按专业查看均分、相关学科背景、作品集或工作经验要求。",
          "学信网可按接收院校要求提供并发送高考成绩、学历、学位及成绩单等认证报告；确认报告类型、语言和传输方式后再办理，并核对证件信息一致。英语成绩要分别满足学校和签证要求，不能只按一个统一分数准备。自行申请或通过校方授权中介均应按学校要求办理。",
        ],
        links: [sourcesZh.studyApply, sourcesZh.chsi, sourcesZh.melbourneChina],
      },
      {
        id: "budget",
        title: "家庭留学预算怎么算？",
        paragraphs: [
          "用同一种货币比较两个或三个目标课程：第一年学费及全程学费、住宿、日常生活、海外学生健康保险（OSHC）、签证费、机票、租房押金和应急储备。以学校当前报价和课程学制为准；把奖学金按实际获批金额计算，不要提前扣减未获批的资助。",
          "签证资金证明的最低要求不等于真实生活成本。建议家长按汇率变化和学费上涨留出余量，不依赖未确定的兼职收入支付学费。",
        ],
        links: [sourcesZh.studyCosts, sourcesZh.costCalculator],
      },
      {
        id: "student-visa",
        title: "如何办理500学生签证？",
        paragraphs: [
          "学校录取通知书（Offer）不等于签证。接受录取并按学校要求办理注册确认书（CoE）后，按澳大利亚内政事务部要求准备学生签证申请。申请应核对课程CRICOS注册、有效CoE、OSHC（符合豁免的除外），并使用文件清单工具按护照所属国家及院校核对所需英语、资金等证明。",
          "自2026年10月2日起，大多数申请人须在澳大利亚境外递交申请，并在境外获批。只有持符合条件的签证且符合特定豁免条件的人士才可在澳大利亚境内递交。请按自身情况核对最新规定。",
          "真实学生（GS）要求着重学习目的，解释为什么选这个专业和学校、对未来有什么帮助，并用真实材料佐证。不要套用他人签证文案，也不要相信“保签”承诺。",
        ],
        links: [sourcesZh.visa, sourcesZh.visaChanges, sourcesZh.checklist, sourcesZh.genuineStudent, sourcesZh.studyVisa],
      },
      {
        id: "family-checklist",
        title: "家长和学生最终核对清单",
        paragraphs: [
          "在付款前逐项核对：课程名称及代码、入学要求、申请截止日期、全程费用、退款条款、住宿与保险安排。只向学校确认的渠道付款；如使用中介，先从大学官网查验授权。",
          "遇到自称警方、领馆或移民官员并以逮捕、遣返等名义索款的来电，立即挂断，独立核实；和家人保持联系，防范所谓“虚拟绑架”诈骗。",
        ],
        links: [sourcesZh.scamwatch, sourcesZh.studyApply],
      },
    ],
    links: [
      { label: "比较澳大利亚大学（英文）", href: "/universities", lang: "en" },
      { label: "2027年大学申请截止日期（英文）", href: "/deadlines", lang: "en" },
      { label: "留学预算计算器（英文）", href: "/cost-calculator", lang: "en" },
      { label: "500学生签证指南（英文）", href: "/visas/student-500", lang: "en" },
    ],
    sources: Object.values(sourcesZh),
  },
};
