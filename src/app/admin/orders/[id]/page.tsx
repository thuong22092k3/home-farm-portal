import { AdminEntityDetail } from "@/components/admin-entity-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <AdminEntityDetail section="orders" id={(await params).id} />;
}
