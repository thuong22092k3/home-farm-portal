"use client";

import { LoadingContent } from "@/components/loading-content";
import { useState } from "react";

import Image from "next/image";
import { portalSession } from "@/data/api/apiClient";
import { OrderConversation } from "@/components/order-conversation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MapPin } from "lucide-react";
import type { ApiErrorResponse } from "@/data/api/apiClient";
import { text, portalStatusLabel } from "@/data/api/api.utils";
import { useActivateFarmerContractMutation, useConfirmFarmerOrderMutation, useFarmerOrderQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";

const statusLabels: Record<string, string> = {
  PAID: "Đã thanh toán",
  AWAITING_FARMER_CONFIRMATION: "Chờ nhà vườn xác nhận",
  CONFIRMED: "Nhà vườn đã xác nhận",
  HARVESTED: "Đã thu hoạch",
  FULFILLING: "Đang giao",
  COMPLETED: "Hoàn tất",
  ADOPTED: "Đã được nhận nuôi",
  SUCCEEDED: "Thành công",
  FAILED: "Thất bại",
  PENDING: "Đang chờ",
  PENDING_PAYMENT: "Chờ thanh toán",
  CANCELLED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền",
};

function statusLabel(value: unknown) {
  const status = text(value);
  return statusLabels[status] ?? portalStatusLabel(value);
}

export function FarmerOrderDetail({ id }: { id: string }) {
  const query = useFarmerOrderQuery(id);
  const confirmation = useConfirmFarmerOrderMutation(id);
  const activation = useActivateFarmerContractMutation(id);
  const order = query.data;
  const [treePage, setTreePage] = useState(0);
  const trees = order?.adoptedTrees ?? [];
  const treesPerPage = 20;
  const treePageCount = Math.ceil(trees.length / treesPerPage);
  const plotName = text(order?.plot?.name ?? order?.plot?.cropType, text(order?.plotId));
  const image = order?.plot?.imageUrl;
  const [canConfirm, completed] = [
    order?.status === "PAID" ||
      (order?.status === "AWAITING_FARMER_CONFIRMATION" && order.paymentMethod === "COD"),
    order?.status === "COMPLETED",
  ];
  const error = query.error as ApiErrorResponse | null;

  return (
    <section className="mx-auto max-w-[1440px]">
      <Link href="/orders" className="inline-flex items-center gap-2 rounded-lg border border-[#183f31]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#347858] hover:bg-[#edf3e6]">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Quay lại đơn nhận nuôi
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight sm:text-4xl">Chi tiết đơn nhận nuôi</h1>
      {query.isPending && <LoadingContent label="Đang tải đơn hàng…" />}
      {query.isError && <p role="alert" className="rounded-xl border border-red-200 bg-white p-6 text-red-700">
        {error?.status === 404 ? "Không tìm thấy đơn nhận nuôi này." : error?.status === 403 ? "Bạn không có quyền xem đơn này." : "Không tải được đơn hàng. Vui lòng thử lại."}
      </p>}
      {order && (
        <div className="grid overflow-hidden rounded-2xl border border-[#183f31]/12 bg-white shadow-sm md:grid-cols-2">
          <figure className="relative isolate min-h-72 lg:min-h-96 overflow-hidden bg-[#153f30]">
            <Image src={typeof image === "string" && /^(https:\/\/|\/(?!\/))/.test(image) ? image : "/images/orchard-farmer.jpg"}
              alt="" fill unoptimized sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="flex items-center gap-2 text-sm"><MapPin aria-hidden="true" className="size-4" />Lô trồng</p>
              <p className="mt-1 text-2xl font-bold">{plotName}</p>
              <p className="mt-1 text-sm">{statusLabel(order.plot?.status)}{!image && " · Ảnh minh họa"}</p>
            </figcaption>
          </figure>
          <div className="p-6 sm:p-8">
            <span className="inline-flex rounded-full bg-[#e3efd9] px-3 py-1 text-sm font-bold text-[#285c44]">{order.handedOverAt && ["HARVESTED", "FULFILLING"].includes(order.status) ? "Đã bàn giao" : statusLabel(order.status)}</span>
            <dl className="mt-4 divide-y divide-[#183f31]/10 text-sm">
              <div className="py-4"><dt className="font-bold">Mã đơn</dt><dd className="mt-1 break-all">{text(order.orderCode ?? order.code ?? order.id)}</dd></div>
              {order.adoptionKind && <div className="py-4"><dt className="font-bold">Phạm vi nhận nuôi</dt><dd>{order.adoptionKind === "TREE_GROUP" ? `${order.adoptedTreeIds?.length ?? 0} cây${(order.adoptionLotIds?.length ?? 0) > 1 ? ` ở ${order.adoptionLotIds?.length} lô` : " cùng lô"}` : order.adoptionKind === "LOT" ? `Cả lô${order.adoptedTreeIds?.length ? ` · ${order.adoptedTreeIds.length} cây` : ""}` : "Một cây"}</dd></div>}
              {order.harvestActual && <div className="py-4">
                <dt className="font-bold">{order.harvestActual.finalized ? "Tổng thực thu đã chốt" : "Thực thu đến hiện tại"}</dt>
                <dd>{order.harvestActual.fruitCount === undefined ? "" : `${order.harvestActual.fruitCount} trái · `}{order.harvestActual.yieldKg} kg</dd>
              </div>}
              {typeof order.customerName === "string" && <div className="py-4"><dt className="font-bold">Người nhận nuôi</dt><dd>{order.customerName}</dd></div>}
              {typeof order.fulfillmentMethod === "string" && <div className="py-4"><dt className="font-bold">Hình thức nhận hàng</dt><dd>{portalStatusLabel(order.fulfillmentMethod)}</dd></div>}
              <div className="py-4"><dt className="font-bold">Thanh toán</dt><dd className="mt-1">{portalStatusLabel(order.paymentMethod)} · {order.payment ? statusLabel(order.payment.status) : "Chưa có giao dịch"}</dd></div>
            </dl>
            {canConfirm && !confirmation.isSuccess && (
              <button type="button" onClick={() => confirmation.mutate()} disabled={confirmation.isPending}
                className="mt-3 w-full rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                {confirmation.isPending ? "Đang xác nhận…" : "Xác nhận đơn"}
              </button>
            )}
            {(completed || confirmation.isSuccess || order.status === "CONFIRMED") && (
              <p role="status" className="mt-3 flex items-center gap-2 text-sm text-[#347858]">
                <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                {completed ? "Đơn đã hoàn tất." : "Đơn đã được nhà vườn xác nhận."}
              </p>
            )}
            {order.status === "CONFIRMED" && !order.contract && !activation.isSuccess && (
              <button type="button" onClick={() => activation.mutate()} disabled={activation.isPending}
                className="mt-3 w-full rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
                {activation.isPending ? "Đang khởi tạo…" : "Khởi tạo vụ mùa"}
              </button>
            )}
            {(order.contract || activation.isSuccess) && <p role="status" className="mt-3 text-sm text-[#347858]">Đã tạo hợp đồng mùa vụ.</p>}
            {activation.isError && <p role="alert" className="mt-3 text-sm text-red-700">Chưa thể khởi tạo vụ mùa. Kiểm tra trạng thái đơn rồi thử lại.</p>}
            {confirmation.isError && canConfirm && (
              <p role="alert" className="mt-3 text-sm text-red-700">Xác nhận thất bại. Kiểm tra trạng thái đơn rồi thử lại.</p>
            )}
          </div>
        </div>
      )}
      {order && (
        <section aria-label="Vị trí vườn trong đơn hàng" className="my-6 rounded-2xl border border-[#183f31]/12 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold">Vị trí trong vườn</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="font-bold">Nhà vườn</dt><dd className="mt-1">{text(order.farm?.name ?? order.farmName, "Chưa có thông tin")}{order.farm?.region ? ` · ${order.farm.region}` : ""}</dd></div>
            <div><dt className="font-bold">Lô</dt><dd className="mt-1">{order.lots?.length ? order.lots.map((lot) => lot.name).join(", ") : "Không gắn lô riêng"}</dd></div>
          </dl>
          {trees.length > 0 && <div className="mt-5">
            <h3 className="font-bold">Cây trong đơn ({trees.length})</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {trees.slice(treePage * treesPerPage, (treePage + 1) * treesPerPage).map((tree) => <li key={tree.id} className="rounded-lg bg-[#f2f7ed] px-3 py-2 text-sm">{tree.name ?? tree.cropType ?? tree.id}{tree.lotName ? <span className="text-[#5a7065]"> · Lô {tree.lotName}</span> : null}</li>)}
            </ul>
            {treePageCount > 1 && <div className="mt-3 flex items-center gap-3 text-sm"><button type="button" className="rounded border px-3 py-1 disabled:opacity-50" disabled={treePage === 0} onClick={() => setTreePage((page) => Math.max(0, page - 1))}>Trang trước</button><span>{treePage + 1}/{treePageCount}</span><button type="button" className="rounded border px-3 py-1 disabled:opacity-50" disabled={treePage + 1 >= treePageCount} onClick={() => setTreePage((page) => Math.min(treePageCount - 1, page + 1))}>Trang sau</button></div>}
          </div>}
        </section>
      )}
      {order && (
        <section className="my-6 rounded-2xl border border-[#183f31]/12 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold">Nhật ký chăm sóc</h2>
          <p className="mb-4 mt-1 text-sm">Xem các cập nhật của {plotName}.</p>
          <div className="flex flex-wrap gap-3">
            {order.harvestId ? <Link className="rounded-lg border px-4 py-2 font-semibold" href={`/harvest/${encodeURIComponent(order.harvestId)}`}>Xem thu hoạch</Link> :
              ["CONFIRMED", "GROWING", "READY_TO_HARVEST"].includes(order.status) &&
              <Link className="rounded-lg border px-4 py-2 font-semibold" href={`/harvest/new?orderId=${encodeURIComponent(id)}`}>Ghi thu hoạch</Link>}
            <Link className="rounded-lg border px-4 py-2 font-semibold" href={`/journal?${new URLSearchParams({ plotId: order.adoptionLotId ?? order.plotId, orderId: id })}`}>Xem nhật ký cây hoặc lô</Link>
            {["CONFIRMED", "GROWING", "READY_TO_HARVEST", "HARVESTED", "FULFILLING", "SHIPPING", "COMPLETED"].includes(order.status) &&
              <Link className="rounded-lg bg-[#153f30] px-4 py-2 font-semibold text-white" href={`/journal/new?${new URLSearchParams({ plotId: order.adoptionLotId ?? order.plotId, orderId: id })}`}>Tạo nhật ký</Link>}
          </div>
        </section>
      )}
      {order && <OrderConversation orderId={id} viewerId={portalSession()?.user.id ?? ""} />}
    </section>
  );
}
