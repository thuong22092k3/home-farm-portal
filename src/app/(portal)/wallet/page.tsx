"use client";

import { useState } from "react";
import { WalletCards } from "lucide-react";
import { FarmerPageHeader, MetricStrip, WorkList } from "@/components/farmer-page";
import { ListPagination, useLocalPage } from "@/components/list-pagination";
import { LoadingContent } from "@/components/loading-content";
import { matchesRecord, RecordFilters } from "@/components/record-filters";
import { apiNumber, formatDate, portalStatusLabel, text } from "@/data/api/api.utils";
import { useFarmerWalletQuery } from "@/data/api/farmer-wallet/farmer-wallet.hooks";
import type { ApiEntity } from "@/data/api/types/base.type";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const money = (value: unknown) => currency.format(apiNumber(value));
const sum = (items: ApiEntity[]) => items.reduce((total, item) => total + apiNumber(item.amount), 0);

export default function WalletPage() {
  const query = useFarmerWalletQuery();
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [view, setView] = useState("entries");
  const { entries = [], payouts = [] } = query.data ?? {};
  const isPayout = view === "payouts";
  const records = isPayout ? payouts : entries;
  const options = [...new Set(records.map((item) => text(isPayout ? item.status : item.type, "")))]
    .filter(Boolean).map((value) => [value, portalStatusLabel(value)] as const);
  const page = useLocalPage(records.filter((item) =>
    (!filters.status || (isPayout ? item.status : item.type) === filters.status) &&
    matchesRecord(filters.q, item.id, item.orderCode, item.orderId, portalStatusLabel(item.type), portalStatusLabel(item.status)),
  ).sort((a, b) => text(b.createdAt).localeCompare(text(a.createdAt))));

  function update(change: Partial<typeof filters>) {
    setFilters({ ...filters, ...change });
    page.setPage(1);
  }

  return <section className="mx-auto max-w-6xl">
    <FarmerPageHeader icon={WalletCards} eyebrow="Tài chính" title="Ví và giải ngân"
      description="Theo dõi các khoản ghi sổ và lịch sử yêu cầu giải ngân của nhà vườn." />
    {query.isPending && <LoadingContent label="Đang tải sổ ví…" />}
    {query.isError && <p role="alert" className="my-4 text-red-700">
      Không tải được sổ ví. <button type="button" className="underline" onClick={() => void query.refetch()}>Thử lại</button>
    </p>}
    {query.data && <>
      <MetricStrip items={[
        { label: "Số dư ghi sổ", value: money(query.data.balance) },
        { label: "Giá trị yêu cầu chờ duyệt", value: money(sum(payouts.filter((item) => item.status === "REQUESTED"))) },
        { label: "Giá trị yêu cầu đã duyệt", value: money(sum(payouts.filter((item) => item.status === "APPROVED"))) },
        { label: "Phí đã ghi sổ", value: money(sum(entries.filter((item) => item.type === "PLATFORM_FEE"))) },
      ]} />
      <div className="my-4 flex flex-wrap gap-2" aria-label="Loại bản ghi">
        {[["entries", "Giao dịch ví"], ["payouts", "Yêu cầu giải ngân"]].map(([value, label]) =>
          <button type="button" key={value} aria-pressed={view === value}
            className="rounded-lg border border-[#cad7cb] px-4 py-2 text-sm font-semibold aria-pressed:bg-[#e5eedf]"
            onClick={() => { setView(value); update({ status: "", q: "" }); }}>{label}</button>)}
      </div>
      <RecordFilters {...filters} label={isPayout ? "Mã yêu cầu hoặc trạng thái" : "Mã đơn hoặc loại giao dịch"}
        options={options} optionLabel={isPayout ? "Trạng thái" : "Loại giao dịch"}
        setQ={(q) => update({ q })} setStatus={(status) => update({ status })} />
      <WorkList title={isPayout ? "Yêu cầu giải ngân" : "Giao dịch ví"} empty="Không có bản ghi phù hợp."
        items={page.items.map((item) => {
          const reference = text(isPayout ? item.id : (item.orderCode ?? item.orderId), "");
          return {
            title: (isPayout ? "Yêu cầu giải ngân" : portalStatusLabel(item.type)) + " · " + money(item.amount),
            meta: [reference && (isPayout ? "Mã #" : "Đơn #") + reference, formatDate(item.createdAt)].filter(Boolean).join(" · "),
            status: isPayout ? portalStatusLabel(item.status) : "Đã ghi sổ",
          };
        })} />
      <ListPagination pagination={page.pagination} onPageChange={page.setPage} />
    </>}
  </section>;
}
