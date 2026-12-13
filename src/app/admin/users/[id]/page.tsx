import { redirect } from "next/navigation";
import { CustomerDetail } from "./customer-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === "new") redirect("/admin/users");
  return <CustomerDetail id={id} />;
}
