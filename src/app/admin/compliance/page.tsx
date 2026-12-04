"use client";

import { ListPagination, useLocalPage } from "@/components/list-pagination";
import { JournalPhoto } from "@/components/journal-photo";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { FarmerPageHeader, WorkList } from "@/components/farmer-page";
import { createInspectionAPI } from "@/data/api/admin-compliance/admin-compliance.api";
import { useAdminComplianceQuery } from "@/data/api/admin-compliance/admin-compliance.hooks";
import { formatDate, portalImageUrls, text } from "@/data/api/api.utils";
import { portalSession } from "@/data/api/apiClient";
import type { ApiEntity } from "@/data/api/types/base.type";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export default function CompliancePage() {
  const query = useAdminComplianceQuery();
  const router = useRouter();
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: (harvestId: string) => createInspectionAPI({ harvestId, inspectorId: portalSession()?.user.id ?? "" }),
    onSuccess: async (check) => {
      await cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.COMPLIANCE });
      if (check.id) router.push("/admin/compliance/" + encodeURIComponent(check.id));
    },
  });
  const pending = useLocalPage(query.data?.pendingHarvests ?? []);
  const checks = useLocalPage(query.data?.qualityChecks ?? []);
  const certificates = useLocalPage(query.data?.certifications ?? []);

  return (
    <section className="mx-auto max-w-6xl">
      <FarmerPageHeader icon={ShieldCheck} eyebrow="Kiểm soát chất lượng" title="QA/QC và tuân thủ"
        description="Mở đợt thu hoạch đang chờ, tạo phiếu và ghi kết quả kiểm định." />
      {query.isPending && <LoadingContent label="Đang tải dữ liệu kiểm định…" />}
      {query.isError && <p className="mt-6" role="alert">Không tải được dữ liệu. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button></p>}
      {query.data && (
        <div className="mt-6 space-y-5">
          <section className="rounded-xl border border-[#183f31]/15 bg-white p-5">
            <h2 className="text-lg font-bold">Đợt chờ kiểm định</h2>
            {!pending.items.length && <p className="mt-3 text-sm text-[#536a5d]">Chưa có đợt thu hoạch chờ kiểm định.</p>}
            <ul className="divide-y divide-[#183f31]/10">
              {pending.items.map((harvest) => harvest.id && (
                <li key={harvest.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="flex items-start gap-3">{portalImageUrls(harvest.imageUrls).slice(0, 1).map((url) => <JournalPhoto key={url} src={url} alt="" thumbnail />)}<div><p className="font-bold">{text(harvest.plotName, "Đợt thu hoạch")}</p>
                    <p className="text-sm text-[#536a5d]">{text(harvest.actualYieldKg)} kg · {formatDate(harvest.harvestedAt)} · Đơn #{text(harvest.orderId).slice(0, 8)}</p><p className="text-sm text-[#536a5d]">{[harvest.farmName, harvest.farmRegion, harvest.farmerName].filter(Boolean).join(" · ")}</p></div></div>
                  {typeof harvest.inspectionId === "string" ?
                    <Link className="text-sm font-bold text-[#347858] underline" href={"/admin/compliance/" + encodeURIComponent(harvest.inspectionId)}>Mở phiếu</Link> :
                    <button type="button" disabled={create.isPending} onClick={() => create.mutate(harvest.id!)}
                      className="rounded-lg bg-[#153f30] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                      {create.isPending && create.variables === harvest.id ? "Đang tạo…" : "Tạo phiếu kiểm định"}
                    </button>}
                </li>
              ))}
            </ul>
            <ListPagination pagination={pending.pagination} onPageChange={pending.setPage} />
            {create.isError && <p role="alert" className="mt-3 text-sm text-red-700">Không tạo được phiếu kiểm định. Vui lòng thử lại.</p>}
          </section>
          <WorkList title="Phiếu kiểm định" empty="Chưa có phiếu kiểm định." items={checks.items.flatMap((check) => check.id ? [{
            title: text((check.harvest as ApiEntity | undefined)?.plotName, "Phiếu kiểm định") + " · #" + check.id.slice(0, 8),
            photo: portalImageUrls((check.harvest as ApiEntity | undefined)?.imageUrls)[0],
            meta: [(check.harvest as ApiEntity | undefined)?.farmName, "Đợt #" + text(check.harvestId).slice(0, 8), formatDate(check.createdAt)].filter(Boolean).join(" · "),
            status: check.result === "PASSED" ? "Đạt" : check.result === "FAILED" ? "Không đạt" : "Chờ kết quả",
            href: "/admin/compliance/" + encodeURIComponent(check.id),
          }] : [])} />
          <ListPagination pagination={checks.pagination} onPageChange={checks.setPage} />
          <WorkList title="Chứng nhận" empty="Chưa có chứng nhận." items={certificates.items.map((cert) => ({
            title: text(cert.name ?? cert.type, "Chứng nhận"), meta: text(cert.code ?? cert.id), status: text(cert.status),
          }))} />
          <ListPagination pagination={certificates.pagination} onPageChange={certificates.setPage} />
        </div>
      )}
    </section>
  );
}
