"use client";

import { useState } from "react";
import { matchesRecord, RecordFilters } from "@/components/record-filters";
import { ListPagination, pageMeta, useLocalPage } from "@/components/list-pagination";
import { LoadingContent } from "@/components/loading-content";

import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { Camera, ChevronRight, MapPin, Mic, Wifi, WifiOff } from "lucide-react";
import { ApiStatus } from "@/components/api-status";
import { FarmerPageHeader, MetricStrip, StatusPill, WorkList, type Metric, type WorkItem } from "@/components/farmer-page";
import type { UseQueryResult } from "@tanstack/react-query";
import { unwrapPortalList, apiEntities, apiNumber, formatDate, formatMoney, portalStatusLabel, text } from "@/data/api/api.utils";
import type { ApiEntity } from "@/data/api/types/base.type";

function farmerMetrics(endpoint:string,data:unknown):string[]{
  const object=(data&&typeof data==="object"?data:{}) as Record<string,unknown>;
  const items=Array.isArray(data)?data as ApiEntity[]:[];
  const maps:Record<string,string[]>={
    "farmer/orders":[text(items.filter(i=>i.status==="PAID" || (i.status==="AWAITING_FARMER_CONFIRMATION" && i.paymentMethod==="COD")).length),text(items.filter(i=>["CONFIRMED","GROWING","SHIPPING"].includes(text(i.status))).length),text(items.filter(i=>i.status==="COMPLETED").length),formatMoney(items.reduce((sum,i)=>sum+apiNumber(i.total),0))],
    "farmer/plots":[text(items.length),text(items.filter(i=>i.status==="ADOPTED"||i.status==="GROWING").length),text(items.filter(i=>i.status==="AVAILABLE").length),text(items.filter(i=>i.status==="PENDING_APPROVAL").length)],
    "farmer/journal":[text(items.length),text(items.filter(i=>i.syncStatus==="SYNCED").length),text(items.filter(i=>i.syncStatus!=="SYNCED").length),text(items.filter(i=>i.aiAnalysisStatus==="COMPLETED").length)],
    "farmer/iot":[text(apiEntities(object.readings).at(0)?.temperature,"—")+"°C",text(apiEntities(object.readings).at(0)?.soilMoisture,"—")+"%",text(apiEntities(object.readings).at(0)?.ph,"—"),text(apiEntities(object.alerts).length)],
    "farmer/ai":[text(items.length),text(items.filter(i=>typeof i.fruitCount==="number" || typeof i.detectedFruitCount==="number").length),text(items.filter(i=>i.farmerValidation).length),text(items.filter(i=>i.aiAnalysisStatus==="FAILED").length)],
    "farmer/livestreams":[text(items.length),text(items.reduce((sum,i)=>sum+apiNumber(i.viewerCount),0)),text(items.filter(i=>i.status==="LIVE").length),text(items.filter(i=>i.status==="PENDING_APPROVAL").length)],
    "farmer/harvests":[text(apiEntities(object.upcomingPlots).length),text(apiEntities(object.harvests).reduce((sum,i)=>sum+apiNumber(i.actualYieldKg),0))+" kg",text(apiEntities(object.qualityChecks).length),text(apiEntities(object.harvests).filter(i=>i.status==="QA_PASSED").length)],
    "farmer/wallet":[formatMoney(object.balance),text(apiEntities(object.entries).length),text(apiEntities(object.payouts).filter(i=>i.status==="REQUESTED").length),text(apiEntities(object.payouts).filter(i=>i.status==="APPROVED").length)],
    "farmer/reports":[formatMoney(object.totalRevenue),text(object.actualYieldKg,"0")+" kg",text(object.diaryUpdates,"0"),text(object.completedOrders,"0")]
  };
  return maps[endpoint]??[];
}

function farmerRecords(data:unknown, endpoint:string, plots:ApiEntity[]):WorkItem[]{
  const isOrder = endpoint === "farmer/orders";
  const isPlot = endpoint === "farmer/plots";
  const isJournal = endpoint === "farmer/journal";
  const isFruitAnalysis = endpoint === "farmer/ai";
  const iot = endpoint === "farmer/iot";
  const payload = iot && data && typeof data === "object" && "readings" in data ? data.readings : data;
  return apiEntities(payload).map((item)=>{
    const plot = plots.find((entry) => entry.id === item.plotId);
    const plotName = text(item.plotName ?? plot?.name ?? plot?.cropType, "Lô trồng");
    const photo = Array.isArray(item.mediaUrls) ? item.mediaUrls.find((value) => typeof value === "string" && /^https?:\/\//i.test(value) && !/[?&]image=[^&]+\.bin(?:&|$)/.test(value)) : undefined;
    return {
    photo: isFruitAnalysis && typeof item.fruitCountImageUrl === "string" ? item.fruitCountImageUrl : isJournal ? photo : isPlot && Array.isArray(item.imageUrls) && typeof item.imageUrls[0] === "string" ? item.imageUrls[0] : undefined,
    href: item.id && (isOrder || isJournal || isPlot || isFruitAnalysis) ? (isOrder ? "/orders/" : (isJournal || isFruitAnalysis) ? "/journal/" : "/trees/") + encodeURIComponent(item.id) : undefined,
    title: iot ? text(item.plotName ?? item.plotId, "Chỉ số tại vườn") : isFruitAnalysis && typeof item.fruitCount === "number" ? `${plotName} · ${item.fruitCount} quả trong ảnh` : isOrder ? [plotName, item.customerName].filter(Boolean).join(" · ") : isJournal ? portalStatusLabel(item.activityType) + " · " + plotName : text(item.title??item.name??item.cropType??item.activityType??item.type??item.plotId,"Bản ghi từ API"),
    meta: iot ? [formatDate(item.recordedAt ?? item.createdAt), text(item.temperature) + " °C", text(item.soilMoisture) + "% độ ẩm đất", "pH " + text(item.ph)].join(" · ") : isOrder ? [text(item.orderCode ?? item.code ?? item.id).slice(0, 8), item.farmName ? `Vườn: ${text(item.farmName)}` : "", Array.isArray(item.lotNames) && item.lotNames.length ? `Lô: ${item.lotNames.join(", ")}` : "", typeof item.treeCount === "number" && item.treeCount ? `${item.treeCount} cây` : "", formatDate(item.createdAt), formatMoney(item.total), item.adoptionKind ? portalStatusLabel(item.adoptionKind) : "", item.paymentMethod ? portalStatusLabel(item.paymentMethod) : ""].filter(Boolean).join(" · ") :
      isJournal ? [formatDate(item.occurredAt ?? item.createdAt), text(item.description, ""), item.orderId ? "Đơn #" + text(item.orderId).slice(0, 8) : ""].filter(Boolean).join(" · ") :
      [item.season,item.region,item.email,item.expectedHarvestAt?`Thu hoạch ${formatDate(item.expectedHarvestAt)}`:null].filter(Boolean).map(String).join(" · ")||text(item.id),
    status: iot ? (apiNumber(item.temperature) > 35 || (item.soilMoisture != null && apiNumber(item.soilMoisture) < 35) ? "Cần kiểm tra" : "Đã ghi nhận") : isFruitAnalysis ? (typeof item.confirmedFruitCount === "number" ? "Đã xác nhận"
      : item.aiAnalysisStatus === "FAILED" ? "Cần thử lại"
      : item.aiAnalysisStatus === "COMPLETED" ? "Chờ xác nhận"
      : "Đang đếm quả") : isOrder || isJournal || isPlot ? portalStatusLabel(item.status ?? item.syncStatus) : portalStatusLabel(item.status ?? item.syncStatus),
    };
  });
}

export function FarmerOperationPage({ endpoint, query, icon, eyebrow, title, description, metrics, featureTitle, featureCopy, image="/images/orchard-farmer.jpg", action, actionHref, plots = [], mode="default", onPageChange, filters }:{ endpoint:string; query:UseQueryResult<unknown>; icon:LucideIcon; eyebrow:string; title:string; description:string; metrics:Pick<Metric, "label" | "tone">[]; featureTitle:string; featureCopy:string; image?:string; action?:string; actionHref?:string; plots?:ApiEntity[]; mode?:"default"|"journal"|"iot"|"ai"; onPageChange?:(page:number)=>void; filters?:React.ReactNode }){

  const payload = unwrapPortalList(query.data);
  const items = farmerRecords(payload, endpoint, plots);
  const [localFilters, setLocalFilters] = useState({ q: "", status: "" });
  const filtered = useLocalPage(items.filter((item) => matchesRecord(localFilters.q, item.title, item.meta, item.status) && (!localFilters.status || item.status === localFilters.status)));
  const server = onPageChange ? pageMeta(query.data) : undefined;

  if (query.isPending && !filters) return <LoadingContent />;
  if (query.isError && !filters) return (
    <div className="mx-auto max-w-6xl rounded-lg border border-[#183f31]/15 bg-white p-6 text-sm" role="alert">
      Không tải được dữ liệu. <button type="button" className="font-bold underline" onClick={() => query.refetch()}>Thử lại</button>
    </div>
  );
  const values = farmerMetrics(endpoint, payload);
  const visibleMetrics = metrics.map((metric, index) => ({
    label: metric.label, tone: metric.tone, value: values[index] ?? "—",
  }));
  const visibleItems = onPageChange ? items : filtered.items;
  return <div className="mx-auto max-w-[1380px]"><FarmerPageHeader icon={icon} eyebrow={eyebrow} title={title} description={description} action={action} actionHref={actionHref}/><ApiStatus />{server && <p className="mt-3 text-xs">Thống kê trên trang hiện tại</p>}<MetricStrip items={visibleMetrics}/><div className="mt-6 grid gap-6 xl:grid-cols-[1.08fr_.92fr]"><div>{filters ?? (!onPageChange && <RecordFilters {...localFilters} setQ={(value) => { setLocalFilters({ ...localFilters, q: value }); filtered.setPage(1); }} setStatus={(value) => { setLocalFilters({ ...localFilters, status: value }); filtered.setPage(1); }} label="Tìm trong danh sách" options={[...new Set(items.map((item) => item.status))].map((status) => [status, status] as const)} />)}{query.isPending ? <LoadingContent /> : query.isError ? <p role="alert">Không tải được dữ liệu. <button className="underline" onClick={() => void query.refetch()}>Thử lại</button></p> : <WorkList title="Danh sách" items={visibleItems} empty="Không có dữ liệu phù hợp."/>}<ListPagination pagination={server ?? filtered.pagination} onPageChange={onPageChange ?? filtered.setPage}/></div><section className="relative min-h-[390px] overflow-hidden rounded-2xl bg-[#153f30] text-white"><Image src={image} fill sizes="(max-width:1280px) 100vw,45vw" alt="Vườn cây đang được chăm sóc" className="object-cover opacity-45"/><div className="absolute inset-0 bg-gradient-to-t from-[#102f25] via-[#153f30]/45 to-transparent"/><div className="relative flex h-full min-h-[390px] flex-col justify-between p-6 sm:p-8"><div className="flex items-center gap-2">{mode === "iot" && <StatusPill tone="green">Dữ liệu cảm biến</StatusPill>}{endpoint === "farmer/orders" && <StatusPill tone="green">Xác nhận nhận nuôi</StatusPill>}<div className="ml-auto flex items-center gap-2 text-[10px] font-bold text-white/70"><Wifi className="size-4"/>Đã đồng bộ</div></div><div><h2 className="max-w-lg text-3xl font-black leading-tight tracking-[-.04em]">{featureTitle}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-white/70">{featureCopy}</p>{mode==="journal"&&<div className="mt-5 flex flex-wrap gap-2">{[[Camera,"Chụp ảnh"],[Mic,"Nói để ghi"],[WifiOff,"Lưu ngoại tuyến"]].map(([Icon,label])=>{const C=Icon as LucideIcon;return <button key={label as string} className="inline-flex items-center gap-2 rounded-lg bg-white/12 px-3.5 py-2 text-xs font-bold backdrop-blur"><C className="size-4"/>{label as string}</button>})}</div>}<div className="mt-6 flex items-center gap-2 text-xs font-black uppercase tracking-[.12em] text-[#d6eda9]"><MapPin className="size-4"/> Vườn xanh Lâm Đồng <ChevronRight className="size-4"/></div></div></div></section></div></div>;
}
