import { UnitDetailPageView } from "@/components/views/unit-detail-page-view";

export default async function UnitDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <UnitDetailPageView code={code} />;
}
