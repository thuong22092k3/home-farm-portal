"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getFarmerOrdersAPI } from "@/data/api/farmer-orders/farmer-orders.api";
import { RecordFilters, recordFilterField, useRecordFilters } from "@/components/record-filters";
import { portalStatusLabel } from "@/data/api/api.utils";
import { BookOpenCheck } from "lucide-react";
import { useFarmerJournalQuery } from "@/data/api/farmer-journal/farmer-journal.hooks";
import Link from "next/link";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export function JournalList({
  plotId,
  orderId,
}: {
  plotId?: string;
  orderId?: string;
}) {
  const { page, setPage } = useListPage();
  const filters = useRecordFilters(setPage);
  const [selectedOrder, setSelectedOrder] = useState(orderId ?? "");
  const orders = useQuery({
    queryKey: ["farmer-journal-order-options", plotId],
    queryFn: async ({ signal }) => {
      const items = [];
      for (let page = 1; ; page++) {
        const response = await getFarmerOrdersAPI(
          { plotId, page, size: 100 },
          signal,
        );
        items.push(...response.data);
        if (!response.hasNext) return items;
      }
    },
  });
  const query = useFarmerJournalQuery({
    page,
    size: listPageSize,
    plotId,
    orderId: selectedOrder.trim() || undefined,
    q: filters.q,
    syncStatus: filters.status,
  });
  return (
    <>
      {(plotId || orderId) && (
        <div className="mx-auto mb-4 flex max-w-[1380px] flex-wrap items-center gap-4 text-sm">
          <span>Đang xem theo lô trồng</span>
          {orderId && (
            <Link
              className="font-semibold underline"
              href={`/orders/${encodeURIComponent(orderId)}`}
            >
              Về đơn liên quan
            </Link>
          )}
          <Link className="font-semibold underline" href="/journal">
            Xem tất cả
          </Link>
        </div>
      )}
      <FarmerOperationPage
        filters={
          <RecordFilters
            {...filters}
            label="Nội dung, tên lô hoặc mã đơn"
            options={["SYNCED", "PENDING_SYNC"].map(
              (value) => [value, portalStatusLabel(value)] as const,
            )}
          >
            <label className="text-xs font-medium">
              Mã đơn nhận nuôi
              <select
                className={recordFilterField + " max-w-[16rem]"}
                value={selectedOrder}
                onChange={(e) => {
                  setSelectedOrder(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tất cả đơn</option>
                {selectedOrder &&
                  !orders.data?.some((order) => order.id === selectedOrder) && (
                    <option value={selectedOrder}>
                      Đơn #{selectedOrder.slice(0, 8)}
                    </option>
                  )}
                {orders.data?.flatMap((order) =>
                  order.id
                    ? [
                        <option key={order.id} value={order.id}>
                          {[
                            order.orderCode ??
                              order.code ??
                              "#" + order.id.slice(0, 8),
                            order.customerName,
                            order.plotName,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </option>,
                      ]
                    : [],
                )}
              </select>
              {orders.isError && (
                <button
                  type="button"
                  className="underline"
                  onClick={() => void orders.refetch()}
                >
                  Tải lại danh sách đơn
                </button>
              )}
            </label>
          </RecordFilters>
        }
        endpoint={ENDPOINTS.FARMER.JOURNAL}
        query={query}
        onPageChange={setPage}
        icon={BookOpenCheck}
        eyebrow="Minh bạch canh tác"
        title="Nhật ký 1 chạm"
        description="Chọn lô, ghi hoạt động chăm sóc và đính kèm ảnh."
        action="Tạo nhật ký"
        actionHref={`/journal/new?${new URLSearchParams({ ...(plotId ? { plotId } : {}), ...(selectedOrder.trim() ? { orderId: selectedOrder.trim() } : {}) })}`}
        metrics={[
          { label: "Nhật ký trong danh sách" },
          { label: "Đã đồng bộ" },
          { label: "Chờ đồng bộ" },
          { label: "Đã phân tích AI" },
        ]}
        featureTitle="Ghi một lần, khách hàng theo dõi cả mùa vụ"
        featureCopy="Xem các hoạt động chăm sóc đã ghi cho từng lô trồng."
      />
    </>
  );
}
