"use client";

import { PhotoCamera } from "@/components/photo-camera";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft, Camera, Upload } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFarmerJournalAPI } from "@/data/api/farmer-journal/farmer-journal.api";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

const inputClass = "mt-2 w-full rounded-lg border border-[#183f31]/20 bg-white ps-3 py-2.5 font-normal";

export default function NewJournalPage() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [camera, setCamera] = useState(false);
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  const [page, setPage] = useState(1);
  const [plotId, setPlotId] = useState("");
  const [validation, setValidation] = useState("");
  const attempt = useRef<{ content: string; syncId: string } | null>(null);
  const plots = useFarmerPlotsQuery({ page });
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  function choosePhoto(file: File | null) {
    attempt.current = null;
    setPhoto(file);
    setPhotoPreview(file?.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  }

  const journal = useMutation({
    mutationFn: async (entry: Parameters<typeof createFarmerJournalAPI>[0]) => {
      if (!photo) return createFarmerJournalAPI(entry);
      if (uploaded.current?.file !== photo) {
        const response = await fetch("/api/journal-media", { method: "POST", headers: { "Content-Type": photo.type || "application/octet-stream", "X-File-Name": encodeURIComponent(photo.name) }, body: photo });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Chưa tải được tệp.");
        uploaded.current = { file: photo, url: data.url };
      }
      return createFarmerJournalAPI({ ...entry, mediaUrls: [uploaded.current.url, ...entry.mediaUrls] });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.JOURNAL }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plotId || journal.isPending || journal.isSuccess || camera) return;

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
    setValidation("");
    const entry = {
      plotId,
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
      <Link href="/journal" className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]">
        <ArrowLeft aria-hidden="true" className="size-4" /> Quay lại nhật ký
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">Ghi hoạt động chăm sóc</h1>
      {journal.isSuccess ? (
        <div className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <p role="status" className="mb-4 font-bold text-[#347858]">Đã gửi nhật ký.</p>
          <Link href="/journal" className="underline">Xem danh sách nhật ký</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <fieldset disabled={journal.isPending} className="space-y-5">
            <label className="block text-sm font-bold">
              Lô trồng
              <select className={inputClass + " pe-10"} value={plotId} onChange={(event) => setPlotId(event.target.value)} required>
                <option value="">Chọn lô trồng</option>
                {plots.data?.data.map((plot) => <option key={plot.id} value={plot.id}>{String(plot.name ?? plot.cropType)} · {plot.season}</option>)}
              </select>
            </label>
            {plots.isPending && <LoadingContent label="Đang tải lô trồng…" />}
            {plots.isError && <p role="alert" className="text-sm text-red-700">Không tải được lô trồng. <button type="button" onClick={() => plots.refetch()} className="underline">Thử lại</button></p>}
            {plots.isSuccess && !plots.data.totalItems && <p role="status" className="text-sm">Nhà vườn chưa có lô trồng.</p>}
            {(page > 1 || plots.data?.hasNext) && (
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
            {validation && <p role="alert" className="text-sm text-red-700">{validation}</p>}
            {journal.isError && <p role="alert" className="text-sm text-red-700">{journal.error instanceof Error ? journal.error.message : "Chưa gửi được nhật ký. Kiểm tra kết nối và thử lại."}</p>}
            <button type="submit" disabled={!plotId || journal.isPending || !!camera}
              className="w-full rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
              {journal.isPending ? "Đang gửi…" : "Gửi nhật ký"}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
