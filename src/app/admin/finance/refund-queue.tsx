"use client";

import { RequiredMark } from "@/components/form-feedback";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, portalHeaders } from "@/data/api/apiClient";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

type Refund = {
  id: string;
  orderId: string;
  amount: number;
  provider: string;
  mode?: string;
  status: string;
  refundStatus?: "PENDING" | "SUCCEEDED";
  refundResultCode?: number | null;
  refundHttpStatus?: number | null;
};

const refundKey = ["finance-refund-candidates"];
const options = { headers: portalHeaders("admin") };
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function RefundQueue() {
  const cache = useQueryClient();
  const candidates = useQuery({
    queryKey: refundKey,
    queryFn: () => apiClient.get<Refund[]>("payments/refund-candidates", options),
  });
  const refund = useMutation({
    mutationFn: ({ id, reason, retry }: { id: string; reason?: string; retry?: boolean }) =>
      apiClient.post<Refund>(`payments/${encodeURIComponent(id)}/refund`, { reason, retry }, { ...options, timeout: 45_000 }),
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: refundKey });
      void cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.FINANCE });
    },
  });

  return (
    <section className="mt-6 space-y-3 rounded-lg border border-[#d8e1d3] bg-white p-4">
      <h2 className="text-lg font-bold">Hoàn tiền giao dịch</h2>
      <p className="text-sm text-[#536a5d]">Đơn đã hủy, đơn không đạt kiểm định trước giao hàng và giao dịch cần đối soát.</p>
      {candidates.isPending && <p role="status" className="text-sm">Đang tải giao dịch…</p>}
      {candidates.isError && <p role="alert" className="text-sm text-red-700">Chưa tải được giao dịch.{" "}
        <button type="button" className="underline" onClick={() => void candidates.refetch()}>Thử lại</button>
      </p>}
      {candidates.isSuccess && !candidates.data.length && <p className="text-sm">Chưa có giao dịch cần xử lý.</p>}
      {refund.isError && <p role="alert" className="text-sm text-red-700">{refund.error.message || "Chưa xử lý được hoàn tiền."}</p>}
      <ul className="divide-y divide-[#d8e1d3]">
        {candidates.data?.map((item) => {
          const pending = item.refundStatus === "PENDING";
          const done = item.status === "REFUNDED";
          const active = refund.isPending && refund.variables?.id === item.id;
          return (
            <li key={item.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <a href={`/admin/orders/${encodeURIComponent(item.orderId)}`} className="font-semibold underline">Đơn #{item.orderId.slice(0, 8).toUpperCase()}</a>
                <strong>{money.format(item.amount)}</strong>
                <span>{item.mode === "MOMO_SANDBOX" ? "MoMo Sandbox" : item.mode === "VNPAY_SANDBOX" ? "VNPay Sandbox" : `${item.provider} · Demo`}</span>
                <span className="rounded bg-[#edf3e8] px-2 py-1 font-semibold">{done ? "Đã hoàn" : pending ? "Chờ xác nhận" : "Chờ duyệt"}</span>
              </div>
              {pending && <p className="text-[#536a5d]">
                MoMo chưa xác nhận hoàn tiền.
                {item.refundResultCode != null ? ` Mã MoMo ${item.refundResultCode}.` : ""}
                {item.refundHttpStatus != null ? ` HTTP ${item.refundHttpStatus}.` : ""}
              </p>}
              {!done && !pending && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                event.preventDefault();
                const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
                if (reason) refund.mutate({ id: item.id, reason });
              }}>
                <label className="grid min-w-48 flex-1 gap-1 text-sm font-semibold"><span>Lý do hoàn tiền<RequiredMark /></span>
                  <input name="reason" placeholder="Nhập lý do hoàn tiền" required maxLength={500}
                    className="rounded-md border px-3 py-2 font-normal" disabled={refund.isPending} />
                </label>
                <button disabled={refund.isPending} className="rounded-md bg-[#153f30] px-3 py-2 font-semibold text-white disabled:opacity-50">
                  {active ? "Đang xử lý…" : "Hoàn toàn bộ"}
                </button>
              </form>}
              {pending && <div className="flex flex-wrap gap-3">
                <button type="button" disabled={refund.isPending} className="font-semibold underline" onClick={() => refund.mutate({ id: item.id })}>
                  {active ? "Đang kiểm tra…" : "Kiểm tra với MoMo"}
                </button>
                <button type="button" disabled={refund.isPending} className="font-semibold underline" onClick={() => refund.mutate({ id: item.id, retry: true })}>
                  Gửi lại cùng mã hoàn
                </button>
              </div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
