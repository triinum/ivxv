import { notFound } from "next/navigation";
import { AnalysisView } from "@/components/analysis-view";
import { getListingById } from "@/lib/catalog";

export default async function ObjektPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ rent?: string }>;
}) {
  const { id } = await params;
  const { rent } = await searchParams;
  const listing = getListingById(decodeURIComponent(id));
  if (!listing) notFound();
  const rentPerM2 = Number(rent);
  const rentValue = Number.isFinite(rentPerM2) ? rentPerM2 : 0;

  return <AnalysisView listing={listing} rentPerM2={rentValue} />;
}
