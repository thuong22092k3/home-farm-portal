import { FarmerPlotScreen } from "../farmer-plot-screen";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <FarmerPlotScreen id={slug} />;
}
