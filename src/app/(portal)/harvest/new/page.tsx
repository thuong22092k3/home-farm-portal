"use client";

import { PhotoCamera } from "@/components/photo-camera";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Upload } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { useFarmerOrdersQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { createFarmerHarvestAPI } from "@/data/api/farmer-harvests/farmer-harvests.api";
import type { ApiErrorResponse } from "@/data/api/apiClient";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export default function NewHarvestPage() {
  const router = useRouter();
  const cache = useQueryClient();
  const orders = useFarmerOrdersQuery({ size: 100 });
  const plots = useFarmerPlotsQuery({ size: 100 });
  const eligible = orders.data?.data.filter((order) => order.id && ["CONFIRMED", "GROWING"].includes(String(order.status))) ?? [];
  const [files, setFiles] = useState<File[]>([]);
  const [camera, setCamera] = useState(false);
  const [fileError, setFileError] = useState("");
  const uploaded = useRef(new Map<File, string>());
  function addFiles(selected: File[]) {
    if (!selected.length) return;
    if (files.length + selected.length > 10 || selected.some((file) =>
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024)) {
      setFileError("Chọn tối đa 10 ảnh JPEG, PNG, WebP hoặc GIF, mỗi ảnh tối đa 5 MB.");
      return;
    }
    setFiles([...files, ...selected]);
    setFileError("");
    setCamera(false);
  }
  const create = useMutation({
    retry: false,
    mutationFn: async (input: Parameters<typeof createFarmerHarvestAPI>[0]) => {
      const imageUrls: string[] = [];
      for (const file of files) {
        let url = uploaded.current.get(file);
        if (!url) {
          const response = await fetch("/api/journal-media", {
            method: "POST", headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) }, body: file,
          });
          const result = await response.json();
          if (!response.ok || typeof result.url !== "string") throw new Error(result.message ?? "Không tải được ảnh minh chứng.");
          url = result.url as string;
          uploaded.current.set(file, url);
        }
        imageUrls.push(url);
      }
      return createFarmerHarvestAPI({ ...input, imageUrls });
    },
    onSuccess: async (harvest) => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.HARVESTS }),
        cache.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.ORDERS }),
      ]);
      router.push("/harvest/" + encodeURIComponent(harvest.id));
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending || camera) return;
    const data = new FormData(event.currentTarget);
    create.mutate({ orderId: String(data.get("orderId")), actualYieldKg: Number(data.get("actualYieldKg")), note: String(data.get("note") ?? "").trim() });
  }

  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/harvest" className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]"><ArrowLeft className="size-4" aria-hidden="true" />Quay lại thu hoạch</Link>
      <h1 className="my-5 text-3xl font-black">Tạo đợt thu hoạch</h1>
      {orders.isPending && <LoadingContent label="Đang tải đơn nhận nuôi…" />}
      {orders.isError && <p role="alert">Không tải được đơn nhận nuôi. <button type="button" className="underline" onClick={() => orders.refetch()}>Thử lại</button></p>}
      {orders.isSuccess && !eligible.length && <p>Chưa có đơn đã xác nhận hoặc đang chăm sóc để ghi nhận thu hoạch.</p>}
      {eligible.length > 0 && (
        <form onSubmit={submit} className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <fieldset disabled={create.isPending} className="space-y-5">
            <label className="block text-sm font-bold">Đơn nhận nuôi
              <select name="orderId" required defaultValue="" className="mt-2 w-full rounded-lg border border-[#183f31]/20 py-2.5 ps-3 pe-10 font-normal">
                <option value="">Chọn đơn</option>
                {eligible.map((order) => {
                  const plot = plots.data?.data.find((item) => item.id === order.plotId);
                  return <option key={order.id} value={order.id}>{String(plot?.name ?? plot?.cropType ?? "Lô trồng")} · {order.id?.slice(0, 8)}</option>;
                })}
              </select>
            </label>
            <label className="block text-sm font-bold">Sản lượng thực tế (kg)
              <input name="actualYieldKg" type="number" required min="0.001" step="any" className="mt-2 w-full rounded-lg border border-[#183f31]/20 p-2.5 font-normal" />
            </label>
            <label className="block text-sm font-bold">Ghi chú thu hoạch
              <textarea name="note" maxLength={2000} rows={3} className="mt-2 w-full rounded-lg border border-[#183f31]/20 p-2.5 font-normal" />
            </label>
            <div className="space-y-2 text-sm">
              <p className="font-bold">Ảnh minh chứng thu hoạch</p>
              <p>{files.length}/10 ảnh · Tối đa 5 MB mỗi ảnh</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={camera || files.length >= 10} onClick={() => { setFileError(""); setCamera(true); }} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-bold disabled:opacity-50"><Camera className="size-4" aria-hidden="true" />Chụp ảnh</button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-bold focus-within:ring-2"><Upload className="size-4" aria-hidden="true" />Tải ảnh lên
                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple disabled={files.length >= 10} onChange={(event) => {
                    addFiles(Array.from(event.currentTarget.files ?? []));
                    event.currentTarget.value = "";
                  }} />
                </label>
              </div>
              {camera && <PhotoCamera onClose={() => setCamera(false)} onCapture={(file) => addFiles([file])} />}
              {fileError && <p role="alert" className="text-red-700">{fileError}</p>}
              {files.map((file, index) => <div key={index} className="flex flex-wrap gap-2">
                <span className="break-all">{file.name}</span><button type="button" className="underline" onClick={() => { setFiles(files.filter((_, i) => i !== index)); setFileError(""); }}>Bỏ ảnh</button>
              </div>)}
            </div>
            {create.isError && <p role="alert" className="text-sm text-red-700">{(create.error as unknown as ApiErrorResponse).message}</p>}
            <p className="text-sm text-[#536a5d]">Đợt mới sẽ chuyển sang chờ kiểm định QA/QC.</p>
            <button type="submit" disabled={camera || create.isPending} className="rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{create.isPending ? "Đang lưu…" : "Ghi nhận thu hoạch"}</button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
