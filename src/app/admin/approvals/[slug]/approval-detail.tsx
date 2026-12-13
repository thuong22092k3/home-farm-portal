"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingContent } from "@/components/loading-content";
import { approvalStatusLabel, approvalTypeLabel, formatDate, text } from "@/data/api/api.utils";
import { decideAdminApprovalAPI, getAdminApprovalAPI } from "@/data/api/admin-approvals/admin-approvals.api";
import type { ApiEntity } from "@/data/api/types/base.type";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export function ApprovalDetail({ id }: { id: string }) {
  const cache = useQueryClient();
  const [note, setNote] = useState("");
  const query = useQuery({ queryKey: [...QUERY_KEYS.ADMIN.APPROVALS, id], queryFn: () => getAdminApprovalAPI(id) });
  const decision = useMutation({
    retry: false,
    mutationFn: (value: "APPROVED" | "REJECTED") => decideAdminApprovalAPI(id, value, note.trim()),
    onSuccess: () => cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.APPROVALS }),
  });
  const item = query.data;
  const resource = item?.resource as ApiEntity | undefined;
  const images = Array.isArray(resource?.imageUrls) ? resource.imageUrls.filter(
    (url): url is string => typeof url === "string" && (/^https?:\/\//i.test(url) && URL.canParse(url) || /^\/images\//.test(url)),
  ) : [];
  const type = approvalTypeLabel(item?.type, resource?.kind);
  const hasFarm = ["PLOT", "PARTNER", "FARMER_REGISTRATION"].includes(text(item?.type));
  const location = [...new Set([resource?.address, resource?.region].filter(Boolean))].join(", ");

  const registrationFields = [
    ["Loại đối tác", resource?.partnerType === "COOPERATIVE" ? "Hợp tác xã" : resource?.partnerType === "FARM" ? "Nhà vườn" : undefined],
    ["Tên pháp lý", resource?.legalName],
    ["Mã số thuế / đăng ký", resource?.registrationNumber],
    ["Cây trồng hoặc sản phẩm", resource?.businessDescription],
    ["Vai trò người phụ trách", resource?.contactRole],
    ["Số điện thoại", resource?.contactPhone],
    ["Email đăng nhập", resource?.contactEmail],
    ["Ngân hàng", resource?.bankName],
    ["Chủ tài khoản", resource?.bankAccountHolder],
    ["Số tài khoản", resource?.bankAccountLast4 ? `•••• ${resource.bankAccountLast4}` : undefined],
    ["Phiên bản tài liệu đã đồng ý", resource?.policyVersion],
    ["Ngày xác nhận tài liệu", resource?.policiesAcceptedAt ? formatDate(resource.policiesAcceptedAt) : undefined],
  ];

  return <section className="mx-auto max-w-[1440px] space-y-5">
    <Link href="/admin/approvals" className="font-bold text-[#347858]">← Hàng chờ phê duyệt</Link>
    <h1 className="text-3xl font-black">{text(item?.subject, type)}</h1>
    {query.isPending && <LoadingContent label="Đang tải hồ sơ…" />}
    {query.isError && <p role="alert">Không tải được hồ sơ. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button></p>}
    {item && <article className="space-y-5 rounded-md border border-[#d8e1d3] bg-white p-6">
      {item.type === "PLOT" && <div className="relative h-44 overflow-hidden rounded-md sm:h-60">
        <Image src={images[0] || "/images/orchard-farmer.jpg"} alt={images[0] ? "Ảnh hồ sơ" : "Ảnh minh họa nhà vườn"} fill unoptimized sizes="(max-width: 640px) 100vw, 80vw" className="object-cover" />
        <p className="absolute bottom-3 left-3 rounded-sm bg-white px-3 py-1 text-sm font-semibold">{approvalStatusLabel(item.status)}</p>
      </div>}
      <dl className="grid gap-4 text-sm sm:grid-cols-2 [&_dt]:font-bold">
        <div><dt>Nội dung cần duyệt</dt><dd>{type}</dd></div>
        <div><dt>Trạng thái</dt><dd>{approvalStatusLabel(item.status)}</dd></div>
        <div><dt>Người gửi</dt><dd>{text(item.submitterName ?? item.submittedBy)}</dd></div>
        <div><dt>Ngày gửi</dt><dd>{formatDate(item.createdAt)}</dd></div>
        {hasFarm && <>
          <div><dt>Chủ vườn</dt><dd>{text(resource?.ownerName, "Chưa cập nhật")}</dd></div>
          <div><dt>Tên vườn</dt><dd>{text(resource?.farmName, "Chưa cập nhật")}</dd></div>
          {item.type === "PLOT" && <div><dt>Lô chứa cây</dt><dd>{text(resource?.parentLotName, "—")}</dd></div>}
          <div><dt>Địa chỉ / khu vực</dt><dd>{location || "Chưa cập nhật"}</dd></div>
        </>}
        {item.type === "FARMER_REGISTRATION" && registrationFields.map(([label, value]) =>
          value == null ? null : <div key={String(label)}><dt>{text(label)}</dt><dd className="break-words">{text(value)}</dd></div>
        )}
        {resource?.season != null && <div><dt>Mùa vụ</dt><dd>{text(resource.season)}</dd></div>}
        {typeof resource?.price === "number" && <div><dt>Giá theo vụ</dt><dd>{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(resource.price)}</dd></div>}
        {resource?.expectedHarvestAt != null && <div><dt>Thu hoạch dự kiến</dt><dd>{formatDate(resource.expectedHarvestAt)}</dd></div>}
        {item.decidedAt != null && <div><dt>Ngày xử lý</dt><dd>{formatDate(item.decidedAt)}</dd></div>}
        {item.decisionNote != null && <div><dt>Ghi chú quyết định</dt><dd className="whitespace-pre-wrap">{text(item.decisionNote)}</dd></div>}
      </dl>
      {item.type === "FARMER_REGISTRATION" && typeof item.licensePhoto === "string" &&
        item.licensePhoto.startsWith("data:image/jpeg;base64,") && (
          <section className="space-y-2 border-t border-[#d8e1d3] pt-4">
            <h2 className="text-sm font-bold">Ảnh giấy phép kinh doanh</h2>
            <Image src={item.licensePhoto} alt="Giấy phép kinh doanh do đối tác gửi" unoptimized
              width={960} height={960} className="h-auto w-auto max-w-full rounded-md border border-[#d8e1d3]" />
          </section>
        )}
      {images.length > (item.type === "PLOT" ? 1 : 0) && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[...new Set(item.type === "PLOT" ? images.slice(1) : images)].map((url, index) => <div key={url} className="relative aspect-[3/2] overflow-hidden rounded-md">
          <Image src={url} alt={`Ảnh hồ sơ ${index + 1}`} fill unoptimized sizes="(max-width: 640px) 50vw, 300px" className="object-cover" />
        </div>)}
      </div>}
      {item.status === "PENDING" && <div className="space-y-3 border-t border-[#d8e1d3] pt-4">
        {item.type === "PLOT" && <p className="text-sm">Hồ sơ được duyệt sẽ xuất hiện trên sơ đồ vườn. Cây thuộc lô chỉ được duyệt khi lô đang mở nhận nuôi.</p>}
        <label className="block text-sm font-bold">Ghi chú quyết định
          <textarea value={note} onChange={(event) => setNote(event.target.value)} disabled={decision.isPending}
            rows={3} maxLength={2000} className="mt-1 block w-full rounded-md border border-[#d8e1d3] p-2 font-normal" />
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={decision.isPending || decision.isSuccess} onClick={() => decision.mutate("APPROVED")}
            className="rounded-md bg-[#153f30] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Phê duyệt</button>
          <button type="button" disabled={decision.isPending || decision.isSuccess} onClick={() => decision.mutate("REJECTED")}
            className="rounded-md border border-red-200 px-5 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">Từ chối</button>
        </div>
      </div>}
      {decision.isPending && <p role="status">Đang lưu quyết định…</p>}
      {decision.isSuccess && <p role="status">Đã lưu quyết định.</p>}
      {decision.isError && <p role="alert" className="text-red-700">{text(decision.error.message, "Không lưu được quyết định.")}</p>}
    </article>}
  </section>;
}
