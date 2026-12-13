"use client";

import { RequiredMark } from "@/components/form-feedback";
import { JournalPhoto } from "@/components/journal-photo";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useAdminComplianceQuery } from "@/data/api/admin-compliance/admin-compliance.hooks";
import { confirmInspectionAPI } from "@/data/api/admin-compliance/admin-compliance.api";
import { formatDate, portalImageUrls, text } from "@/data/api/api.utils";
import type { ApiEntity } from "@/data/api/types/base.type";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export function InspectionDetail({ id }: { id: string }) {
  const query = useAdminComplianceQuery();
  const cache = useQueryClient();
  const confirm = useMutation({
    mutationFn: confirmInspectionAPI,
    onSuccess: () => Promise.all([
      cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.COMPLIANCE }),
      cache.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.HARVESTS }),
    ]),
  });
  const check = query.data?.qualityChecks.find((item) => item.id === id);
  const harvest = check?.harvest as ApiEntity | undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = data.get("result");
    if (!confirm.isPending && (result === "PASSED" || result === "FAILED")) {
      confirm.mutate({ id, result, note: String(data.get("note") ?? "").trim() });
    }
  }

  return (
    <section className="mx-auto max-w-[1440px]">
      <Link href="/admin/compliance" className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]"><ArrowLeft className="size-4" aria-hidden="true" />Quay lại QA/QC</Link>
      <h1 className="my-5 text-3xl font-black">Chi tiết phiếu kiểm định</h1>
      {query.isPending && <LoadingContent label="Đang tải phiếu…" />}
      {query.isError && <p role="alert">Không tải được phiếu. <button type="button" onClick={() => query.refetch()} className="underline">Thử lại</button></p>}
      {query.isSuccess && !check && <p>Không tìm thấy phiếu kiểm định.</p>}
      {check && (
        <article className="space-y-4 rounded-xl border border-[#183f31]/15 bg-white p-6">
          <p className="font-bold">Phiếu #{id.slice(0, 8)} · {text(harvest?.plotName, "Đợt #" + text(check.harvestId).slice(0, 8))}</p>
          <p className="text-sm text-[#536a5d]">Ngày tạo {formatDate(check.createdAt)}</p>
          {harvest && <dl className="grid gap-3 text-sm sm:grid-cols-2 [&_dt]:font-bold">
            <div><dt>Nhà vườn</dt><dd>{[harvest.farmName, harvest.farmRegion].filter(Boolean).join(", ") || "Chưa cập nhật"}</dd></div>
            <div><dt>Người thu hoạch</dt><dd>{text(harvest.farmerName)}</dd></div>
            <div><dt>Ngày thu hoạch</dt><dd>{formatDate(harvest.harvestedAt)}</dd></div>
            <div><dt>Sản lượng thực tế</dt><dd>{typeof harvest.actualYieldKg === "number" ? `${harvest.actualYieldKg} kg` : "Chưa cập nhật"}</dd></div>
            {typeof harvest.orderId === "string" && <div><dt>Đơn nhận nuôi</dt><dd><Link className="underline" href={`/admin/orders/${encodeURIComponent(harvest.orderId)}`}>#{harvest.orderId.slice(0, 8)}</Link></dd></div>}
            <div><dt>Người kiểm định</dt><dd>{text(check.inspectorName)}</dd></div>
            {typeof harvest.note === "string" && <div className="sm:col-span-2"><dt>Ghi chú nhà vườn</dt><dd className="whitespace-pre-wrap">{harvest.note}</dd></div>}
          </dl>}
          <section className="space-y-2">
            <h2 className="font-bold">Ảnh minh chứng thu hoạch</h2>
            {portalImageUrls(harvest?.imageUrls).length ? <div className="grid gap-3 sm:grid-cols-2">
              {portalImageUrls(harvest?.imageUrls).map((url, index) => <JournalPhoto key={url} src={url} alt={`Ảnh minh chứng ${index + 1}`} />)}
            </div> : <p className="text-sm text-[#536a5d]">Chưa có ảnh minh chứng.</p>}
          </section>
          {check.status === "REQUESTED" ? (
            <form onSubmit={submit}>
              <fieldset disabled={confirm.isPending} className="space-y-4">
                <label className="block text-sm font-bold"><span>Kết quả<RequiredMark /></span>
                  <select name="result" required defaultValue="" className="mt-2 w-full rounded-lg border border-[#183f31]/20 py-2.5 ps-3 pe-10">
                    <option value="">Chọn kết quả kiểm định</option><option value="PASSED">Đạt</option><option value="FAILED">Không đạt</option>
                  </select>
                </label>
                <label className="block text-sm font-bold">Ghi chú
                  <textarea name="note" maxLength={1000} rows={3} className="mt-2 w-full rounded-lg border border-[#183f31]/20 p-3 font-normal" />
                </label>
                <button type="submit" className="rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{confirm.isPending ? "Đang lưu…" : "Lưu kết quả"}</button>
              </fieldset>
            </form>
          ) : (
            <div className="space-y-2">
              <p>Kết quả <strong>{check.result === "PASSED" ? "Đạt" : check.result === "FAILED" ? "Không đạt" : text(check.result)}</strong></p>
              {typeof check.note === "string" && check.note && <p className="whitespace-pre-wrap">{check.note}</p>}
            </div>
          )}
          {confirm.isSuccess && <p role="status" className="text-sm text-[#347858]">Đã lưu kết quả kiểm định.</p>}
          {confirm.isError && <p role="alert" className="text-sm text-red-700">Không lưu được kết quả. Vui lòng thử lại.</p>}
        </article>
      )}
    </section>
  );
}
