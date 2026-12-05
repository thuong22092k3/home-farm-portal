import { FarmerPlotScreen } from "../farmer-plot-screen";

export default async function Page({ searchParams }: { searchParams: Promise<{ farmId?: string; lotId?: string; kind?: string }> }) {
  const { farmId, lotId, kind } = await searchParams;
  return <FarmerPlotScreen kind={kind === "LOT" ? "LOT" : undefined}
    farmId={typeof farmId === "string" ? farmId : undefined}
    lotId={typeof lotId === "string" ? lotId : undefined} />;
}
