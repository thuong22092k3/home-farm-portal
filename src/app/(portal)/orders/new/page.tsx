"use client";

import { RecordFilters, useRecordFilters } from "@/components/record-filters";
import { ListPagination, listPageSize, useListPage } from "@/components/list-pagination";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WorkList } from "@/components/farmer-page";
import { text } from "@/data/api/api.utils";
import { useNewFarmerOrdersQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";

export default function NewOrdersPage() {
  const { page, setPage } = useListPage();
  const filters = useRecordFilters(setPage);
  const query = useNewFarmerOrdersQuery({ page, size: listPageSize, q: filters.q });
  const items = (query.data?.data ?? []).flatMap((order) => order.id ? [{
    title: text(order.orderCode ?? order.code ?? order.id),
    meta: [order.customerName, order.plotName ?? order.plotId].filter(Boolean).join(" · "),
    status: "Chờ xác nhận",
    href: "/orders/" + encodeURIComponent(order.id),
  }] : []);

  return (
    <section className="mx-auto max-w-[1440px]">
      <Link href="/orders" className="inline-flex items-center gap-2 rounded-lg border border-[#183f31]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#347858]">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Quay lại đơn nhận nuôi
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">Đơn mới</h1>
      <RecordFilters {...filters} label="Mã đơn, tên khách hoặc tên lô" />
      {query.isPending && <LoadingContent label="Đang tải đơn mới…" />}
      {query.isError && <p role="alert" className="text-red-700">Không tải được danh sách đơn mới. Vui lòng thử lại.</p>}
      {query.isSuccess && <WorkList title="Chờ xác nhận" items={items} empty="Hiện chưa có đơn nào chờ xác nhận." />}
      <ListPagination pagination={query.data} onPageChange={setPage} />
    </section>
  );
}
