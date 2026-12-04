import { JournalForm } from "./journal-form";

export default async function NewJournalPage({ searchParams }: {
  searchParams: Promise<{ plotId?: string | string[]; orderId?: string | string[] }>;
}) {
  const { plotId, orderId } = await searchParams;
  return <JournalForm initialPlotId={typeof plotId === "string" ? plotId : undefined} orderId={typeof orderId === "string" && typeof plotId === "string" ? orderId : undefined} />;
}
