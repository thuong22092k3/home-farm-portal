"use client";

import { RecordFilters, recordFilterField, useRecordFilters } from "@/components/record-filters";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { getFarmerFarmsAPI, getFarmerPlotsAPI } from "@/data/api/farmer-plots/farmer-plots.api";
import { formatMoney, portalStatusLabel } from "@/data/api/api.utils";
import { ListPagination, listPageSize, useListPage } from "@/components/list-pagination";

export default function TreesPage() {
  const { page, setPage } = useListPage();
  const filters = useRecordFilters(setPage);
  const farms = useQuery({ queryKey: ["farmer-farms"], queryFn: getFarmerFarmsAPI });
  const [farmChoice, setFarmChoice] = useState("");
  const [lot, setLot] = useState("");
  const [kind, setKind] = useState("");
  const farmId = farmChoice || farms.data?.[0]?.id || "";
  const lots = useQuery({
    queryKey: ["farmer-inventory-lots", farmId],
    enabled: Boolean(farmId),
    queryFn: async ({ signal }) => {
      const result = [];
      for (let page = 1; ; page++) {
        const response = await getFarmerPlotsAPI({ farmId, kind: "LOT", page, size: 100 }, signal);
        result.push(...response.data);
        if (!response.hasNext) return result;
      }
    },
  });
  const plots = useFarmerPlotsQuery({ page, size: listPageSize, farmId: farmId || undefined, kind: lot ? "TREE" : kind || undefined, parentPlotId: lot || undefined, q: filters.q, status: filters.status });
  const params = new URLSearchParams();
  if (farmId) params.set("farmId", farmId);
  if (lot && lots.data?.some((entry) => entry.id === lot && entry.status === "AVAILABLE")) params.set("lotId", lot);
  const field = recordFilterField;

  return <section className="mx-auto max-w-[1440px] space-y-5">
    <header className="relative overflow-hidden rounded-md bg-[#153f30] px-5 py-8 text-white sm:px-8">
      <Image src="/images/orchards/mekong-garden.webp" alt="" fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#153f30]/95 to-[#153f30]/30" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold">Cây và lô trồng</h1>
        <div className="flex flex-wrap gap-2">
          <Link className="rounded-md border border-white px-4 py-2 text-sm font-bold text-white" href="/trees/farms/new">Thêm nhà vườn</Link>
          {farmId && <Link className="rounded-md bg-white px-4 py-2 text-sm font-bold text-[#153f30]" href={`/trees/new?${params}`}>Thêm cây hoặc lô</Link>}
        </div>
      </div>
    </header>
    {farms.isError ? <p role="alert">Không tải được nhà vườn. <button className="underline" onClick={() => void farms.refetch()}>Thử lại</button></p>
      : farms.isPending ? <p role="status">Đang tải nhà vườn…</p>
      : !farmId ? <p>Bạn chưa có nhà vườn.</p> : <>
      <div className="grid gap-3 border-y border-[#d8e1d3] py-4 text-sm font-medium sm:grid-cols-3">
        <label>Nhà vườn<select className={field} value={farmId} onChange={(event) => { setFarmChoice(event.target.value); setLot(""); setPage(1); }}>
          {farms.data?.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}
        </select></label>
        <label>Lô trồng<select className={field} value={lot} disabled={lots.isPending || lots.isError} onChange={(event) => { setLot(event.target.value); setPage(1); }}>
          <option value="">Tất cả lô</option>
          {lots.data?.map((item) => <option key={item.id} value={item.id}>{item.name ?? item.cropType}</option>)}
        </select></label>
        <label>Loại hồ sơ<select className={field} value={lot ? "TREE" : kind} disabled={Boolean(lot)} onChange={(event) => { setKind(event.target.value); setPage(1); }}>
          <option value="">Tất cả hồ sơ</option><option value="LOT">Lô</option><option value="TREE">Cây</option>
        </select></label>
      </div>
      <RecordFilters {...filters} label="Tên cây, lô, giống hoặc mùa vụ" options={["AVAILABLE","RESERVED","ADOPTED","GROWING","READY_TO_HARVEST","PENDING_APPROVAL","REJECTED"].map((value) => [value, portalStatusLabel(value)] as const)} />
      {lots.isError && <p role="alert">Không tải được danh sách lô. <button className="underline" onClick={() => void lots.refetch()}>Thử lại</button></p>}
      {plots.isPending ? <p role="status">Đang tải cây và lô…</p> : plots.isError ?
        <p role="alert">Không tải được hồ sơ. <button className="underline" onClick={() => void plots.refetch()}>Thử lại</button></p> :
        plots.data.data.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{plots.data.data.map((item) => {
          const image = item.imageUrls?.[0] || item.imageUrl;
          const src = image && (/^https?:\/\//i.test(image) && URL.canParse(image) || image.startsWith("/images/")) ? image : "/images/orchard-farmer.jpg";
          const parent = lots.data?.find((entry) => entry.id === item.parentPlotId);
          return <Link key={item.id} href={`/trees/${encodeURIComponent(item.id)}`} className="overflow-hidden rounded-md border border-[#d8e1d3] bg-white hover:border-[#347858]">
            <div className="relative h-36"><Image src={src} alt="" fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" /></div>
            <div className="space-y-1 p-4">
              <p className="text-xs font-semibold text-[#526b5c]">{item.kind === "LOT" ? "Lô" : parent?.name ?? parent?.cropType ?? "Cây"} · {portalStatusLabel(item.status)}</p>
              <h2 className="text-lg font-bold">{item.name ?? item.cropType}</h2>
              <p className="text-sm">{item.season} · {formatMoney(item.price)}</p>
            </div>
          </Link>;
        })}</div> : <p>Chưa có hồ sơ phù hợp.</p>}
      <ListPagination pagination={plots.data} onPageChange={setPage} />
    </>}
  </section>;
}
