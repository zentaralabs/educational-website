import { ChinaPlanningGuide, chinaPlanningGuideMetadata } from "@/features/international/ChinaPlanningGuide";

export const metadata = chinaPlanningGuideMetadata("en");

export default function ChinaPlanningGuideEnglishPage() {
  return <ChinaPlanningGuide locale="en" />;
}
