import { FarmerOrderDetail } from "./farmer-order-detail";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <FarmerOrderDetail id={slug} />;
}
