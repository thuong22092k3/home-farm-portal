"use client";

import { RequiredMark } from "@/components/form-feedback";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, portalHeaders } from "@/data/api/apiClient";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";

type Ticket = {
  id: string;
  subject?: string;
  description?: string;
  orderId?: string;
  status: string;
  resolution?: string;
  claimPhoto?: string;
};

const statuses = {
  OPEN: "Đã tiếp nhận",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã xử lý",
  CLOSED: "Đã đóng",
};

export function SupportTicketDetail({ id }: { id: string }) {
  const cache = useQueryClient();
  const path = `${ENDPOINTS.ADMIN.SUPPORT}/${encodeURIComponent(id)}`;
  const queryKey = ["admin-support-detail", id];
  const options = { headers: portalHeaders("admin") };
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => apiClient.get<Ticket>(path, { ...options, signal }),
  });
  const update = useMutation({
    mutationFn: (data: { status: string; resolution: string }) =>
      apiClient.patch<Ticket>(path, data, options),
    onSuccess: (ticket) => {
      cache.setQueryData(queryKey, ticket);
      void cache.invalidateQueries();
    },
  });
  const ticket = query.data;
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/support" className="text-sm font-semibold underline">Quay lại hỗ trợ</Link>
      {query.isPending && <p role="status">Đang tải yêu cầu…</p>}
      {query.isError && <p role="alert">Không tải được yêu cầu.{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>Thử lại</button>
      </p>}
      {ticket && <>
        <h1 className="text-2xl font-bold">{ticket.subject ?? "Yêu cầu hỗ trợ"}</h1>
        <div className="space-y-3 rounded-lg border bg-white p-4">
          {ticket.orderId && <p className="break-words text-sm">Đơn hàng {ticket.orderId}</p>}
          {ticket.description && <p className="whitespace-pre-wrap break-words">{ticket.description}</p>}
          {ticket.claimPhoto?.startsWith("data:image/jpeg;base64,") && (
            // eslint-disable-next-line @next/next/no-img-element -- Private inline JPEG evidence.
            <img src={ticket.claimPhoto} alt="Ảnh minh chứng do khách gửi" className="max-h-96 max-w-full rounded-md object-contain" />
          )}
        </div>
        <form className="space-y-4 rounded-lg border bg-white p-4" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          update.mutate({ status: String(data.get("status")), resolution: String(data.get("resolution")) });
        }}>
          <label className="block text-sm font-semibold"><span>Trạng thái<RequiredMark /></span>
            <select name="status" defaultValue={ticket.status} className="mt-1 block w-full rounded border bg-white p-2" required>
              {!Object.hasOwn(statuses, ticket.status) && <option value={ticket.status}>{ticket.status}</option>}
              {Object.entries(statuses).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Phản hồi cho khách
            <textarea name="resolution" defaultValue={ticket.resolution ?? ""} rows={4} maxLength={2000} className="mt-1 block w-full rounded border p-2 font-normal" />
          </label>
          {update.isError && <p role="alert" className="text-sm text-red-700">Chưa lưu được thay đổi. Vui lòng thử lại.</p>}
          {update.isSuccess && <p role="status" className="text-sm text-[#28654c]">Đã cập nhật yêu cầu.</p>}
          <button disabled={update.isPending} className="rounded-md bg-[#153f30] px-4 py-2 font-semibold text-white disabled:opacity-50">
            {update.isPending ? "Đang lưu…" : "Lưu phản hồi"}
          </button>
        </form>
      </>}
    </section>
  );
}
