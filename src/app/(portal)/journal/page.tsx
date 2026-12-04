import { JournalList } from "./journal-list";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ plotId?: string | string[]; orderId?: string | string[] }>;
}) {
  const { plotId, orderId } = await searchParams;
  return <JournalList key={JSON.stringify([plotId, orderId])} plotId={typeof plotId === "string" ? plotId : undefined} orderId={typeof orderId === "string" ? orderId : undefined} />;
}
