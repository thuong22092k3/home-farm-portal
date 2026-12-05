"use client";

import Image from "next/image";
import Link from "next/link";
import { Camera, Upload } from "lucide-react";
import { PhotoCamera } from "@/components/photo-camera";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadingContent } from "@/components/loading-content";
import { formatDate, formatMoney, portalStatusLabel, text } from "@/data/api/api.utils";
import { getFarmerFarmsAPI, getFarmerPlotAPI, getFarmerPlotsAPI, saveFarmerPlotAPI } from "@/data/api/farmer-plots/farmer-plots.api";
import type { FarmerPlotRES } from "@/data/api/farmer-plots/farmer-plots.res";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

const plotKey = (id?: string) => [...QUERY_KEYS.FARMER.PLOTS, "detail", id];
const buttonClass = "rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";
const fieldClass = "mt-1 block w-full rounded border border-[#d8e1d3] bg-white p-2 font-normal";

function photos(plot?: FarmerPlotRES) {
  return [...new Set([...(plot?.imageUrls ?? []), plot?.imageUrl].filter(
    (url): url is string => typeof url === "string" && (/^https?:\/\//i.test(url) && URL.canParse(url) || /^\/images\//.test(url)),
  ))];
}

function FilePreview({ file }: { file: File }) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (preview.current) preview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- Browser-local image preview. */}
    <img ref={preview} alt="" className="h-12 w-16 rounded object-cover" />
    <span className="min-w-0 break-all">{file.name}</span>
  </>;
}

function PlotForm({ plot, close, initialFarmId, initialLotId, initialKind }: { plot?: FarmerPlotRES; close: () => void; initialFarmId?: string; initialLotId?: string; initialKind?: "LOT" }) {
  const router = useRouter();
  const cache = useQueryClient();
  const farms = useQuery({ queryKey: ["farmer-farms"], queryFn: getFarmerFarmsAPI, enabled: !plot });
  const [farmChoice, setFarmChoice] = useState(plot?.farmId ?? initialFarmId);
  const [kind, setKind] = useState(plot?.kind ?? initialKind ?? "TREE");
  const farmId = farmChoice ?? farms.data?.[0]?.id ?? "";
  const lots = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "parent-lots", farmId],
    queryFn: async ({ signal }) => {
      const options: FarmerPlotRES[] = [];
      for (let page = 1; ; page++) {
        const result = await getFarmerPlotsAPI({ farmId, kind: "LOT", page, size: 100 }, signal);
        options.push(...result.data.filter((lot) => ["PENDING_APPROVAL", "AVAILABLE"].includes(lot.status)));
        if (!result.hasNext) return options;
      }
    },
    enabled: kind === "TREE" && !!farmId,
  });
  const [parentChoice, setParentChoice] = useState(plot?.parentPlotId ?? initialLotId ?? "");
  const [images, setImages] = useState(() => photos(plot));
  const [files, setFiles] = useState<File[]>([]);
  const [camera, setCamera] = useState(false);
  const [fileError, setFileError] = useState("");
  const uploaded = useRef(new Map<File, string>());
  const save = useMutation({
    retry: false,
    mutationFn: async (form: FormData) => {
      const imageUrls = [...images];
      for (const file of files) {
        const cached = uploaded.current.get(file);
        if (cached) { imageUrls.push(cached); continue; }
        const response = await fetch("/api/journal-media", {
          method: "POST", headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) }, body: file,
        });
        const result = await response.json();
        if (!response.ok || typeof result.url !== "string") throw new Error(text(result.message, "Không tải được ảnh."));
        uploaded.current.set(file, result.url);
        imageUrls.push(result.url);
      }
      const parentPlotId = kind === "TREE" ? String(form.get("parentPlotId") ?? plot?.parentPlotId ?? "") || null : null;
      return saveFarmerPlotAPI({
        ...(parentPlotId !== (plot?.parentPlotId ?? null) ? { parentPlotId } : {}),
        farmId: plot?.farmId ?? String(form.get("farmId")),
        name: String(form.get("name")).trim() || undefined,
        ...(kind === "LOT" ? { treeCount: Number(form.get("treeCount")) } : {}),
        cropType: String(form.get("cropType")),
        season: String(form.get("season")),
        price: Number(form.get("price")),
        kind: form.get("kind") === "LOT" ? "LOT" : "TREE",
        expectedHarvestAt: String(form.get("expectedHarvestAt") || "") || undefined,
        imageUrls,
      }, plot?.id);
    },
    onSuccess: async (result) => {
      await cache.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.PLOTS });
      if (plot) close();
      else router.replace("/trees/" + encodeURIComponent(result.id));
    },
  });

  const remaining = 10 - images.length - files.length;
  function addPhotos(selected: File[]) {
    if (!selected.length) return;
    if (selected.length > remaining || selected.some((file) =>
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024)) {
      setFileError("Chọn tối đa 10 ảnh JPEG, PNG, WebP hoặc GIF. Mỗi ảnh không quá 5 MB.");
      return;
    }
    setFileError("");
    setFiles([...files, ...selected]);
    setCamera(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!save.isPending && !fileError && !camera) save.mutate(new FormData(event.currentTarget));
  }

  if (!plot && farms.isPending) return <LoadingContent label="Đang tải nhà vườn…" />;
  if (!plot && farms.isError) return <p role="alert">Không tải được nhà vườn. <button type="button" className="underline" onClick={() => farms.refetch()}>Thử lại</button></p>;
  if (!plot && !farms.data?.length) return <p>Chưa có nhà vườn để thêm hồ sơ.</p>;
  return <form onSubmit={submit} className="rounded-md border border-[#d8e1d3] bg-white p-6">
    <fieldset disabled={save.isPending} className="grid gap-4 text-sm font-bold sm:grid-cols-2">
      {!plot && <label>Nhà vườn<select name="farmId" value={farmId} onChange={(event) => { setFarmChoice(event.target.value); setParentChoice(""); }} required className={fieldClass}>{farms.data?.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}</select></label>}
      <label>Loại hồ sơ<select name="kind" value={kind} onChange={(event) => setKind(event.target.value === "LOT" ? "LOT" : "TREE")} className={fieldClass}><option value="TREE">Cây</option><option value="LOT">Lô trồng</option></select></label>
      {kind === "TREE" && <label>Lô trồng
        <select key={`${farmId}-${lots.isSuccess}`} name="parentPlotId" value={parentChoice} onChange={(event) => setParentChoice(event.target.value)} className={fieldClass} disabled={lots.isPending || lots.isError}>
          <option value="">Cây độc lập</option>
          {plot?.parentPlotId && !lots.data?.some((lot) => lot.id === plot.parentPlotId) &&
            <option value={plot.parentPlotId}>Lô hiện tại</option>}
          {lots.data?.map((lot) => <option key={lot.id} value={lot.id}>{lot.name ?? lot.cropType} · {lot.season}</option>)}
        </select>
      </label>}
      <label>Tên cây hoặc lô<input name="name" maxLength={180} defaultValue={plot?.name} className={fieldClass} /></label>
      <label>Giống cây<input name="cropType" required maxLength={180} defaultValue={plot?.cropType} className={fieldClass} /></label>
      <label>Mùa vụ<input name="season" required maxLength={180} defaultValue={plot?.season} className={fieldClass} /></label>
      <label>{kind === "LOT" ? "Giá cả lô theo vụ (đ)" : "Giá mỗi cây theo vụ (đ)"}<input name="price" type="number" min={1} required defaultValue={plot?.price} className={fieldClass} /></label>
      <label>Ngày thu hoạch dự kiến<input name="expectedHarvestAt" type="date" defaultValue={plot?.expectedHarvestAt?.slice(0, 10)} className={fieldClass} /></label>
      {kind === "LOT" && <label>Số cây trong lô
        <input name="treeCount" type="number" required min={Math.max(1, plot?.treeCount ?? 1)} max={Math.max(1000, plot?.treeCount ?? 0)}
          defaultValue={Math.max(1, plot?.treeCount ?? 1)} className={fieldClass} />
        <span className="mt-1 block font-normal text-[#52675b]">Tăng tổng số cây để thêm cây mới vào lô.</span>
      </label>}
      <div className="space-y-2 sm:col-span-2">
        <p>Ảnh cây hoặc lô</p>
        <p className="font-normal text-[#52675b]">{images.length + files.length}/10 ảnh · Tối đa 5 MB mỗi ảnh</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={camera || remaining <= 0} onClick={() => setCamera(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 disabled:opacity-50">
            <Camera className="size-4" aria-hidden="true" /> Chụp ảnh
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 focus-within:ring-2 has-disabled:cursor-default has-disabled:opacity-50">
            <Upload className="size-4" aria-hidden="true" /> Tải ảnh lên
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only"
              disabled={remaining <= 0} onChange={(event) => {
                addPhotos(Array.from(event.currentTarget.files ?? []));
                event.currentTarget.value = "";
              }} />
          </label>
        </div>
        {camera && <PhotoCamera onClose={() => setCamera(false)} onCapture={(file) => addPhotos([file])} />}
        {fileError && <p role="alert" className="text-red-700">{fileError} <button type="button" className="underline" onClick={() => setFileError("")}>Bỏ qua</button></p>}
        <ul className="space-y-2">
          {images.map((url, index) => <li key={url} className="flex items-center gap-2">
            <div className="relative h-12 w-16 overflow-hidden rounded"><Image src={url} alt="" fill sizes="64px" unoptimized className="object-cover" /></div>
            <button type="button" className="underline" onClick={() => setImages(images.filter((image) => image !== url))}>Bỏ ảnh {index + 1}</button>
          </li>)}
          {files.map((file, index) => <li key={index} className="flex gap-2"><FilePreview file={file} /><button type="button" className="underline" onClick={() => setFiles(files.filter((_, i) => i !== index))}>Bỏ</button></li>)}
        </ul>
      </div>
    </fieldset>
    {save.isError && <p role="alert" className="mt-3 text-sm text-red-700">{text(save.error?.message, "Không lưu được hồ sơ.")}</p>}
    <div className="mt-5 flex gap-3">
      <button className={buttonClass} disabled={save.isPending || Boolean(fileError) || camera}>{save.isPending ? "Đang lưu…" : plot && plot.status !== "SKETCH_DRAFT" ? "Lưu thay đổi" : "Gửi duyệt"}</button>
      {plot && <button type="button" disabled={save.isPending} onClick={close} className="px-3 font-bold">Hủy</button>}
    </div>
  </form>;
}

export function FarmerPlotScreen({ id, farmId, lotId, kind }: { id?: string; farmId?: string; lotId?: string; kind?: "LOT" }) {
  const query = useQuery({ queryKey: plotKey(id), queryFn: () => getFarmerPlotAPI(id!), enabled: Boolean(id) });
  const [editing, setEditing] = useState(false);
  const plot = query.data;
  return <section className="mx-auto max-w-[1440px] space-y-5">
    <Link href="/trees" className="font-bold text-[#347858]">← Cây và lô trồng</Link>
    <h1 className="text-3xl font-black">{id ? plot?.name ?? plot?.cropType ?? "Hồ sơ cây và lô trồng" : "Thêm cây hoặc lô trồng"}</h1>
    {!id ? <PlotForm close={() => {}} initialFarmId={farmId} initialLotId={lotId} initialKind={kind} /> :
      query.isPending ? <LoadingContent label="Đang tải hồ sơ…" /> :
      query.isError ? <p role="alert">Không tải được hồ sơ. <button type="button" onClick={() => query.refetch()} className="underline">Thử lại</button></p> :
      plot && <article className="space-y-5">
        <div className="rounded-md border border-[#d8e1d3] bg-white p-6">
          <p className="mb-4 font-bold text-[#347858]">{portalStatusLabel(plot.status)}</p>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 [&_dt]:font-bold">
            <div><dt>Nhà vườn</dt><dd>{text(plot.farm?.name)}</dd></div>
            <div><dt>Lô chứa cây</dt><dd>{plot.parentPlotId ? <Link className="underline" href={`/trees/${encodeURIComponent(plot.parentPlotId)}`}>{text(plot.parentLot?.name ?? plot.parentLot?.cropType, "Xem lô")}</Link> : "—"}</dd></div>
            {plot.kind === "LOT" && <div><dt>Số cây trong lô</dt><dd>{plot.treeCount ?? 0}</dd></div>}
            <div><dt>Mùa vụ</dt><dd>{plot.season}</dd></div>
            <div><dt>Giá theo vụ</dt><dd>{typeof plot.price === "number" ? formatMoney(plot.price) : "Chưa nhập"}</dd></div>
            <div><dt>Thu hoạch dự kiến</dt><dd>{formatDate(plot.expectedHarvestAt)}</dd></div>
            <div><Link className="font-semibold underline" href={`/journal/new?plotId=${encodeURIComponent(id)}`}>Thêm nhật ký</Link></div>
            <div><dt>Nhật ký gần nhất</dt><dd>{text(plot.latestDiary?.title ?? plot.latestDiary?.description ?? plot.latestDiary?.activityType, "Chưa có nhật ký")}</dd></div>
            <div><dt>Độ ẩm đất</dt><dd>{typeof plot.latestReading?.soilMoisture === "number" ? plot.latestReading.soilMoisture + "%" : "Chưa có số đo"}</dd></div>
          </dl>
          {photos(plot).length > 0 && <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos(plot).map((url, index) => <div key={url} className="relative aspect-[3/2] overflow-hidden rounded-lg">
              <Image src={url} alt={plot.cropType + " · ảnh " + (index + 1)} fill sizes="(max-width: 640px) 50vw, 250px" unoptimized className="object-cover" />
            </div>)}
          </div>}
          {!editing && <button type="button" onClick={() => setEditing(true)} className={buttonClass + " mt-5"}>{plot.status === "SKETCH_DRAFT" ? "Bổ sung hồ sơ để gửi duyệt" : "Cập nhật hồ sơ và ảnh"}</button>}
        </div>
        {editing && <PlotForm plot={plot} close={() => setEditing(false)} />}
      </article>}
  </section>;
}
