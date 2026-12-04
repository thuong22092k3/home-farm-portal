"use client";

import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFarmerHarvestsQuery } from "@/data/api/farmer-harvests/farmer-harvests.hooks";
import { updateHarvestProgressAPI } from "@/data/api/farmer-harvests/farmer-harvests.api";
import { harvestStatus } from "@/data/api/farmer-harvests/farmer-harvests.res";
import { formatDate } from "@/data/api/api.utils";
import type { ApiErrorResponse } from "@/data/api/apiClient";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export function HarvestDetail({ id }: { id: string }) {
  const query = useFarmerHarvestsQuery();
  const cache = useQueryClient();
  const progress = useMutation({
    mutationFn: updateHarvestProgressAPI,
    onSuccess: () => cache.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.HARVESTS }),
  });
  const harvest = query.data?.harvests.find((item) => item.id === id);
  const checks = query.data?.qualityChecks.filter((item) => item.harvestId === id) ?? [];
  const nextStep = harvest?.status === "QA_PASSED" && (!harvest.handedOverAt || (harvest.orderStatus === "HARVESTED" && !harvest.shipmentId))
    ? harvest.packedAt ? "HANDED_OVER" : "PACKED"
    : null;

  return (
    <section className="mx-auto max-w-[1440px]">
      <Link href="/harvest" className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]"><ArrowLeft className="size-4" aria-hidden="true" />Quay lại thu hoạch</Link>
      <h1 className="my-5 text-3xl font-black">{harvest?.plotName ? "Thu hoạch · " + harvest.plotName : "Chi tiết đợt thu hoạch"}</h1>
      {query.isPending && <LoadingContent label="Đang tải đợt thu hoạch…" />}
      {query.isError && <p role="alert">Không tải được đợt thu hoạch. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button></p>}
      {query.isSuccess && !harvest && <p>Không tìm thấy đợt thu hoạch này.</p>}
      {harvest && (
        <article className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <p className="font-bold text-[#28654c]">{harvestStatus(harvest)}</p>
          <dl className="my-5 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="font-bold">Ngày thu hoạch</dt><dd>{formatDate(harvest.harvestedAt)}</dd></div>
            <div><dt className="font-bold">Sản lượng thực tế</dt><dd>{harvest.actualYieldKg} kg</dd></div>
            <div><dt className="font-bold">Đơn nhận nuôi</dt><dd><Link className="underline" href={"/orders/" + encodeURIComponent(harvest.orderId)}>{harvest.orderId.slice(0, 8)}</Link></dd></div>
            <div><dt className="font-bold">Phiếu QA/QC</dt><dd>{checks.length ? checks.length + " phiếu" : "Chưa có phiếu kiểm định"}</dd></div>
            {harvest.packedAt && <div><dt className="font-bold">Đóng gói</dt><dd>{formatDate(harvest.packedAt)}</dd></div>}
            {harvest.handedOverAt && <div><dt className="font-bold">Bàn giao</dt><dd>{formatDate(harvest.handedOverAt)}</dd></div>}
          </dl>
          {harvest.status === "AWAITING_QA" && <p className="text-sm text-[#536a5d]">Chờ quản trị viên ghi nhận kết quả kiểm định trước khi đóng gói.</p>}
          {nextStep && (
            <button type="button" disabled={progress.isPending} onClick={() => progress.mutate({ id, step: nextStep })}
              className="rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
              {progress.isPending ? "Đang lưu…" : nextStep === "PACKED" ? "Xác nhận đã đóng gói" : harvest.handedOverAt ? "Đồng bộ giao nhận" : "Xác nhận đã bàn giao"}
            </button>
          )}
          {progress.isError && <p role="alert" className="mt-3 text-sm text-red-700">{(progress.error as unknown as ApiErrorResponse).message}</p>}
        </article>
      )}
    </section>
  );
}
