"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiClient, portalHeaders } from "@/data/api/apiClient";
import { formatDate, portalImageUrls, portalStatusLabel, text } from "@/data/api/api.utils";
import type { ApiEntity } from "@/data/api/types/base.type";
import { LoadingContent } from "@/components/loading-content";
import { JournalPhoto } from "@/components/journal-photo";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function AdminEntityDetail({ section, id }: { section: "orders" | "partners"; id: string }) {
  const isOrder = section === "orders";
  const query = useQuery({
    queryKey: ["admin-detail", section, id],
    queryFn: () => apiClient.get<ApiEntity>(`admin/${section}/${encodeURIComponent(id)}`, { headers: portalHeaders("admin") }),
  });
  const record = query.data;
  const fields = record && (isOrder ? [
    ["Mã đơn", "#" + id],
    ["Khách hàng", record.customerName],
    ["Nhà vườn", [record.farmName, record.farmRegion].filter(Boolean).join(", ")],
    ["Ngày đặt", formatDate(record.createdAt)],
    ["Tổng tiền", typeof record.total === "number" ? money.format(record.total) : undefined],
    ["Thanh toán", record.paymentStatus === "PAID" || record.paymentStatus === "SUCCEEDED" ? "Đã thanh toán" : portalStatusLabel(record.paymentStatus)],
    ["Hình thức nhận", record.fulfillmentMethod === "HOME_DELIVERY" ? "Giao tận nhà" : record.fulfillmentMethod === "FARM_PICKUP" ? "Nhận tại vườn" : undefined],
    ["Người nhận", [record.recipientName, record.recipientPhone].filter(Boolean).join(" · ")],
    ["Địa chỉ giao hàng", record.shippingAddress],
    ["Hoàn tất ngày", record.completedAt ? formatDate(record.completedAt) : undefined],
  ] : [
    ["Mã đối tác", "#" + id],
    ["Chủ vườn", record.ownerName],
    ["Loại đối tác", portalStatusLabel(record.type)],
    ["Khu vực", record.region],
    ["Địa chỉ", record.address],
    ["Chứng nhận", Array.isArray(record.certifications) ? record.certifications.join(", ") : undefined],
  ]);
  const images = portalImageUrls(record?.imageUrls);
  return <section className="mx-auto max-w-[1440px] space-y-5">
    <Link href={`/admin/${section}`} className="font-bold text-[#347858]">← {isOrder ? "Đơn hàng" : "Nhà vườn và HTX"}</Link>
    <h1 className="text-3xl font-black">{text(record?.[isOrder ? "cropName" : "name"], isOrder ? "Chi tiết đơn hàng" : "Chi tiết đối tác")}</h1>
    {query.isPending && <LoadingContent />}
    {query.isError && <p role="alert">Không tải được hồ sơ. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button></p>}
    {record && <article className="space-y-5 rounded-xl border border-[#d8e1d3] bg-white p-6">
      <p className="font-bold text-[#347858]">{portalStatusLabel(record.status)}</p>
      <dl className="grid gap-4 text-sm sm:grid-cols-2 [&_dt]:font-bold">
        {fields?.map(([label, value]) => <div key={String(label)}><dt>{text(label)}</dt><dd className="break-words">{text(value, "Chưa cập nhật")}</dd></div>)}
      </dl>
      {isOrder && <section className="space-y-2"><h2 className="font-bold">Ảnh cây hoặc lô</h2>
        {images.length ? <div className="grid gap-3 sm:grid-cols-2">{images.map((url, index) => <JournalPhoto key={url} src={url} alt={`Ảnh lô ${index + 1}`} />)}</div> :
          <p className="text-sm text-[#536a5d]">Lô này chưa có ảnh.</p>}
      </section>}
    </article>}
  </section>;
}
