import { ApprovalDetail } from "./approval-detail";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <ApprovalDetail id={(await params).slug} />;
}
