import { ChinaPlanningGuide, chinaPlanningGuideMetadata } from "@/features/international/ChinaPlanningGuide";

export const metadata = chinaPlanningGuideMetadata("zh-CN");

export default function ChinaPlanningGuideChinesePage() {
  return <ChinaPlanningGuide locale="zh-CN" />;
}
