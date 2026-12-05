"use client";

import { PhotoCamera } from "@/components/photo-camera";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft, Camera, Upload } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFarmerJournalAPI, uploadJournalMedia } from "@/data/api/farmer-journal/farmer-journal.api";
import { getFarmerOrderAPI } from "@/data/api/farmer-orders/farmer-orders.api";
import { getFarmerPlotAPI, getFarmerPlotsAPI } from "@/data/api/farmer-plots/farmer-plots.api";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { growthStages, supportsFruitCount } from "@/data/api/farmer-journal/growth-stage";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

const inputClass = "mt-2 w-full rounded-lg border border-[#183f31]/20 bg-white ps-3 py-2.5 font-normal";

export function JournalForm({ initialPlotId, orderId }: { initialPlotId?: string; orderId?: string }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [camera, setCamera] = useState(false);
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  const [page, setPage] = useState(1);
  const [plotId, setPlotId] = useState(initialPlotId ?? "");
  const [growthStage, setGrowthStage] = useState("");
  const [countFruit, setCountFruit] = useState(false);
  const [validation, setValidation] = useState("");
  const attempt = useRef<{ content: string; syncId: string } | null>(null);
  const plots = useFarmerPlotsQuery({ page });
  const plotOptions = plots.data?.data ?? [];
  const initialPlot = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "detail", initialPlotId],
    enabled: !!initialPlotId && !plotOptions.some((plot) => plot.id === initialPlotId),
    queryFn: () => getFarmerPlotAPI(initialPlotId!),
  });
  const selectedInitialPlot = initialPlot.data;
  const options = selectedInitialPlot && !plotOptions.some((plot) => plot.id === initialPlotId)
    ? [selectedInitialPlot, ...plotOptions] : plotOptions;
  const selectedPlot = options.find((plot) => plot.id === plotId);
  const fruitStage = growthStage === "FRUITING" || growthStage === "NEAR_HARVEST";
  const isLot = selectedPlot?.kind === "LOT";
  const [observations, setObservations] = useState<{ treeId: string; count: string }[]>([]);
  const [aiTreeId, setAiTreeId] = useState("");
  const [representative, setRepresentative] = useState(false);
  const journalOrder = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, "journal-scope", orderId],
    enabled: Boolean(orderId) && isLot && fruitStage,
    queryFn: ({ signal }) => getFarmerOrderAPI(orderId!, signal),
  });
  const grouped = journalOrder.data?.adoptionKind === "TREE_GROUP";
  const spansLots = (journalOrder.data?.adoptionLotIds?.length ?? 0) > 1;
  const scopedIds = journalOrder.data?.adoptedTreeIds;
  const trees = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "journal-lot-trees", plotId],
    enabled: isLot && fruitStage,
    queryFn: async ({ signal }) => {
      const items = [];
      for (let currentPage = 1; ; currentPage++) {
        const result = await getFarmerPlotsAPI({ parentPlotId: plotId, page: currentPage, size: 100 }, signal);
        items.push(...result.data.filter((tree) => ["AVAILABLE", "RESERVED", "ADOPTED", "GROWING", "HARVESTED"].includes(tree.status)));
        if (!result.hasNext) return items;
      }
    },
  });
  const visibleTrees: { id: string; name?: string; cropType?: string; lotName?: string }[] =
    orderId && (journalOrder.isPending || journalOrder.isError) ? [] :
    grouped && journalOrder.data?.adoptedTrees ? journalOrder.data.adoptedTrees :
      (trees.data ?? []).filter((tree) => !scopedIds || scopedIds.includes(tree.id));
  const aiTrees = visibleTrees.filter((tree) => supportsFruitCount(tree.cropType));
  const countAvailable = fruitStage && (isLot ? aiTrees.length > 0 : supportsFruitCount(selectedPlot?.cropType));
  const photoSuitable = !!photo && ["image/jpeg", "image/png", "image/webp"].includes(photo.type);
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  function choosePhoto(file: File | null) {
    attempt.current = null;
    setPhoto(file);
    setCountFruit(false);
    setPhotoPreview(file?.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  }

  const journal = useMutation({
    mutationFn: async ({ analyze, ...entry }: Parameters<typeof createFarmerJournalAPI>[0] & { analyze: boolean }) => {
      if (!photo) return createFarmerJournalAPI(entry);
      if (uploaded.current?.file !== photo)
        uploaded.current = { file: photo, url: await uploadJournalMedia(photo) };
      return createFarmerJournalAPI({
        ...entry,
        mediaUrls: [uploaded.current.url, ...entry.mediaUrls],
        ...(analyze ? { fruitCountImageUrl: uploaded.current.url } : {}),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.JOURNAL }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlot || !plotId || journal.isPending || journal.isSuccess || camera) return;

    const data = new FormData(event.currentTarget);
    const description = String(data.get("description") ?? "").trim();
    const date = new Date(String(data.get("occurredAt") ?? ""));
    const media = String(data.get("media") ?? "").trim();
    if (!description || Number.isNaN(date.getTime()) || (media && !/^https?:\/\//i.test(media))) {
      setValidation("Nhập nội dung, thời gian hợp lệ và dùng liên kết ảnh HTTP hoặc HTTPS.");
      return;
    }

    if (photo && (photo.size === 0 || photo.size > 5 * 1024 * 1024)) {
      setValidation("Chọn tệp có dung lượng từ 1 byte đến 5 MB.");
      return;
    }
    const analyze = countAvailable && photoSuitable && countFruit;
    const manual = isLot && fruitStage ? observations.map(({ treeId, count }) => ({ treeId, count: Number(count) })) : [];
    if (isLot && fruitStage && (observations.some(({ treeId, count }) => !treeId || count === "" || !Number.isInteger(Number(count)) || Number(count) < 0 || Number(count) > 100_000) ||
        new Set(manual.map(({ treeId }) => treeId)).size !== manual.length ||
        (analyze && (!aiTreeId || manual.some(({ treeId }) => treeId === aiTreeId))))) {
      setValidation("Chọn đúng cây và nhập một số đếm cho mỗi cây trong lần kiểm tra.");
      return;
    }
    setValidation("");
    const entry = {
      plotId,
      ...(orderId && plotId === initialPlotId ? { orderId } : {}),
      growthStage: growthStage || undefined,
      analyze,
      ...(isLot && fruitStage ? {
        fruitObservations: manual,
        representativeSample: representative && !spansLots,
        ...(analyze ? { fruitSampleTreeId: aiTreeId } : {}),
      } : {}),
      activityType: String(data.get("activityType")),
      description,
      occurredAt: date.toISOString(),
      mediaUrls: media ? [media] : [],
    };
    const content = JSON.stringify(entry);
    if (attempt.current?.content !== content) {
      attempt.current = { content, syncId: crypto.randomUUID() };
    }
    journal.mutate({ ...entry, syncId: attempt.current.syncId });
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link href={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/journal"} className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]">
        <ArrowLeft aria-hidden="true" className="size-4" /> {orderId ? "Quay lại đơn nhận nuôi" : "Quay lại nhật ký"}
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">Ghi hoạt động chăm sóc</h1>
      {journal.isSuccess ? (
        <div className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <p role="status" className="mb-4 font-bold text-[#347858]">Đã gửi nhật ký.</p>
          {journal.data.aiAnalysisStatus === "PENDING" && <p className="mb-3 text-sm">Ảnh đang chờ đếm quả.</p>}
          {journal.data.id && <Link href={`/journal/${journal.data.id}`} className="mr-4 underline">Xem nhật ký vừa gửi</Link>}
          <Link href="/journal" className="underline">Xem danh sách nhật ký</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <fieldset disabled={journal.isPending} className="space-y-5">
            <label className="block text-sm font-bold">
              Cây hoặc lô
              <select className={inputClass + " pe-10"} value={plotId} disabled={!!orderId} onChange={(event) => { setPlotId(event.target.value); setCountFruit(false); setObservations([]); setAiTreeId(""); setRepresentative(false); }} required>
                <option value="">Chọn cây hoặc lô</option>
                {options.map((plot) => <option key={plot.id} value={plot.id}>{String(plot.name ?? plot.cropType)} · {plot.season}</option>)}
              </select>
            </label>
            {plots.isPending && <LoadingContent label="Đang tải lô trồng…" />}
            {plots.isError && <p role="alert" className="text-sm text-red-700">Không tải được lô trồng. <button type="button" onClick={() => plots.refetch()} className="underline">Thử lại</button></p>}
            {plots.isSuccess && !plots.data.totalItems && <p role="status" className="text-sm">Nhà vườn chưa có lô trồng.</p>}
            {(!orderId && (page > 1 || plots.data?.hasNext)) && (
              <div className="flex gap-4 text-sm">
                <button type="button" disabled={page === 1} onClick={() => { setPlotId(""); setPage(page - 1); }}>Trang trước</button>
                <button type="button" disabled={!plots.data?.hasNext} onClick={() => { setPlotId(""); setPage(page + 1); }}>Trang sau</button>
              </div>
            )}
            <label className="block text-sm font-bold">
              Công việc
              <select name="activityType" className={inputClass + " pe-10"} required>
                <option value="WATERING">Tưới nước</option>
                <option value="PLANTING">Gieo trồng</option>
                <option value="FERTILIZING">Bón phân</option>
                <option value="PEST_CHECK">Kiểm tra sâu bệnh</option>
                <option value="OTHER">Công việc khác</option>
              </select>
            </label>
            <label className="block text-sm font-bold">
              Thời gian thực hiện
              <input name="occurredAt" type="datetime-local" className={inputClass} required />
            </label>
            <label className="block text-sm font-bold">
              Nội dung nhật ký
              <textarea name="description" className={inputClass} rows={4} maxLength={2000} required />
            </label>
            <div className="space-y-3">
              <p className="text-sm font-bold">Tệp đính kèm</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => { setValidation(""); setCamera(true); }} disabled={!!camera} className="inline-flex items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 text-sm font-bold">
                  <Camera aria-hidden="true" className="size-4" /> Chụp ảnh
                </button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 text-sm font-bold focus-within:ring-2">
                  <Upload aria-hidden="true" className="size-4" /> Chọn tệp
                  <input className="sr-only" type="file" onChange={(event) => { const file = event.target.files?.[0]; if (file) { choosePhoto(file); setCamera(false); } event.target.value = ""; }} />
                </label>
              </div>
              {camera && <PhotoCamera onClose={() => setCamera(false)} onCapture={(file) => {
                choosePhoto(file);
                setCamera(false);
              }} />}
              {photo && <div>
                {/* eslint-disable-next-line @next/next/no-img-element -- Local file preview. */}
                {photoPreview && <img src={photoPreview} alt="Ảnh xem trước" onError={() => setPhotoPreview("")} className="mb-2 max-h-52 rounded-lg object-contain" />}
                <p className="text-sm">{photo.name} <button type="button" onClick={() => choosePhoto(null)} className="ml-2 underline">Bỏ tệp</button></p>
              </div>}
            </div>
            <label className="block text-sm font-bold">
              Liên kết ảnh (không bắt buộc)
              <input name="media" type="url" className={inputClass} placeholder="https://…" />
            </label>
            <label className="block text-sm font-bold">
              Giai đoạn cây (không bắt buộc)
              <select className={inputClass + " pe-10"} value={growthStage} onChange={(event) => {
                setGrowthStage(event.target.value);
                setCountFruit(false);
              }}>
                <option value="">Chọn giai đoạn</option>
                {Object.entries(growthStages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {isLot && fruitStage && <div className="space-y-3 rounded-lg border border-[#c6d7c7] bg-[#f6f9f3] p-4 text-sm">
              <h2 className="font-bold">Số trái quan sát {grouped ? "trong nhóm cây của đơn" : "trong lô"}</h2>
              {journalOrder.isError && <p role="alert">Chưa tải được phạm vi cây của đơn. <button type="button" className="underline" onClick={() => void journalOrder.refetch()}>Thử lại</button></p>}
              <p>Nhập một số đếm cho mỗi cây được kiểm tra. Nhiều ảnh của cùng một cây có thể chứa các trái trùng nhau.</p>
              {trees.isPending && <p role="status">Đang tải cây trong lô…</p>}
              {trees.isError && <p role="alert">Không tải được cây trong lô. <button type="button" className="underline" onClick={() => void trees.refetch()}>Thử lại</button></p>}
              {observations.map((observation, index) => <div key={index} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
                <select aria-label={`Cây quan sát ${index + 1}`} value={observation.treeId} onChange={(event) => setObservations(observations.map((row, i) => i === index ? { ...row, treeId: event.target.value } : row))} className={inputClass}>
                  <option value="">Chọn cây</option>
                  {visibleTrees.map((tree) => <option key={tree.id} value={tree.id}>{[tree.lotName, tree.name ?? tree.cropType].filter(Boolean).join(" · ")}</option>)}
                </select>
                <input aria-label={`Số trái cây ${index + 1}`} type="number" min={0} max={100000} value={observation.count}
                  onChange={(event) => setObservations(observations.map((row, i) => i === index ? { ...row, count: event.target.value } : row))} className={inputClass} />
                <button type="button" className="underline" onClick={() => setObservations(observations.filter((_, i) => i !== index))}>Bỏ</button>
              </div>)}
              <button type="button" className="font-semibold underline disabled:opacity-50" disabled={observations.length >= visibleTrees.length}
                onClick={() => setObservations([...observations, { treeId: "", count: "" }])}>Thêm cây đã đếm</button>
              {spansLots ? <p>Đơn có nhiều lô nên chỉ hiển thị số trái quan sát được.</p> :               <label className="flex items-start gap-2"><input type="checkbox" checked={representative} onChange={(event) => setRepresentative(event.target.checked)} />
                Mẫu đại diện cho {grouped ? "nhóm cây của đơn" : "lô"}. Cho phép ước tính từ ít nhất 3 cây đã xác nhận.</label>}
            </div>}
            {countAvailable && (
              <div className="rounded-lg bg-[#edf4e9] p-4 text-sm">
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={countFruit && photoSuitable} disabled={!photoSuitable}
                    onChange={(event) => setCountFruit(event.target.checked)} />
                  Đếm quả bằng AI từ ảnh đính kèm
                </label>
                {isLot && countFruit && <label className="mt-2 block font-semibold">Cây trong ảnh AI
                  <select className={inputClass} value={aiTreeId} onChange={(event) => setAiTreeId(event.target.value)}>
                    <option value="">Chọn cây đã chụp</option>
                    {aiTrees.map((tree) => <option key={tree.id} value={tree.id}>{[tree.lotName, tree.name ?? tree.cropType].filter(Boolean).join(" · ")}</option>)}
                  </select>
                </label>}
                <p className="mt-1">Chụp hoặc chọn một ảnh JPG, PNG hoặc WebP rõ quả. Bạn có thể duyệt số đếm sau khi gửi nhật ký.</p>
              </div>
            )}
            {validation && <p role="alert" className="text-sm text-red-700">{validation}</p>}
            {journal.isError && <p role="alert" className="text-sm text-red-700">{journal.error instanceof Error ? journal.error.message : "Chưa gửi được nhật ký. Kiểm tra kết nối và thử lại."}</p>}
            <button type="submit" disabled={!selectedPlot || journal.isPending || !!camera}
              className="w-full rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
              {journal.isPending ? "Đang gửi…" : "Gửi nhật ký"}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
