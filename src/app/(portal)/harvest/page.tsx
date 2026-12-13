"use client";

import { useState } from "react";
import { matchesRecord, RecordFilters } from "@/components/record-filters";
import { ListPagination, useLocalPage } from "@/components/list-pagination";
import { LoadingContent } from "@/components/loading-content";

import { PackageCheck } from "lucide-react";
import { FarmerPageHeader, MetricStrip, WorkList } from "@/components/farmer-page";
import { formatDate } from "@/data/api/api.utils";
import { useFarmerHarvestsQuery } from "@/data/api/farmer-harvests/farmer-harvests.hooks";
import { harvestStatus } from "@/data/api/farmer-harvests/farmer-harvests.res";

export default function HarvestPage() {
  const query = useFarmerHarvestsQuery();
  const data = query.data;
  const harvests = data?.harvests ?? [];
  const [filters, update] = useState({ q: "", status: "" });
  const filtered = harvests.filter((item) =>
    matchesRecord(filters.q, item.plotName, item.orderId, item.orderCode) &&
    (!filters.status || harvestStatus(item) === filters.status));
  const page = useLocalPage([...filtered].sort((a, b) => String(b.harvestedAt).localeCompare(String(a.harvestedAt))));

  return (
    <section className="mx-auto max-w-6xl">
      <FarmerPageHeader icon={PackageCheck} eyebrow="Quản lý vườn" title="Thu hoạch và kiểm định"
        description="Ghi nhận sản lượng thực tế, theo dõi kiểm định, đóng gói và bàn giao."
        action="Tạo đợt thu hoạch" actionHref="/harvest/new" />
      {query.isPending && <LoadingContent label="Đang tải các đợt thu hoạch…" />}
      {query.isError && <p role="alert" className="mt-5 text-red-700">
        Không tải được các đợt thu hoạch. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button>
      </p>}
      {data && (
        <>
          <MetricStrip items={[
            { label: "Lô có lịch thu hoạch", value: String(data.upcomingPlots.length) },
            { label: "Sản lượng thực tế", value: harvests.reduce((total, item) => total + (Number(item.actualYieldKg) || 0), 0).toLocaleString("vi-VN") + " kg" },
            { label: "Chờ kiểm định", value: String(harvests.filter((item) => item.status === "AWAITING_QA").length) },
            { label: "Đã bàn giao", value: String(harvests.filter((item) => item.handedOverAt).length) },
          ]} />
          <div className="mt-6">
            <RecordFilters {...filters} label="Tên lô hoặc mã đơn"
              setQ={(q) => { update({ ...filters, q }); page.setPage(1); }}
              setStatus={(status) => { update({ ...filters, status }); page.setPage(1); }}
              options={[...new Set(harvests.map(harvestStatus))].map((status) => [status, status] as const)} />
            <WorkList title="Đợt thu hoạch" empty="Không có đợt thu hoạch phù hợp." items={
              page.items.map((harvest) => ({
                title: harvest.plotName ?? "Đợt thu hoạch",
                meta: [harvest.orderId ? "Đơn #" + (harvest.orderCode ?? harvest.orderId.slice(0, 8)) : "", formatDate(harvest.harvestedAt), harvest.actualYieldKg + " kg"].filter(Boolean).join(" · "),
                status: harvestStatus(harvest),
                href: "/harvest/" + encodeURIComponent(harvest.id),
              }))
            } />
            <ListPagination pagination={page.pagination} onPageChange={page.setPage} />
          </div>
        </>
      )}
    </section>
  );
}
