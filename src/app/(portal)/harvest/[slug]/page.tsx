import { HarvestDetail } from "../harvest-detail";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <HarvestDetail id={slug} />;
}
