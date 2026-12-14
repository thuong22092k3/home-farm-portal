"use client";

import { RequiredMark } from "@/components/form-feedback";
import { uploadJournalMedia } from "@/data/api/farmer-journal/farmer-journal.api";
import { PhotoCamera } from "@/components/photo-camera";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Upload } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { use, useRef, useState, type FormEvent } from "react";
import { getFarmerOrdersAPI } from "@/data/api/farmer-orders/farmer-orders.api";
import { useFarmerOrderQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";
import { createFarmerHarvestAPI } from "@/data/api/farmer-harvests/farmer-harvests.api";
import type { ApiErrorResponse } from "@/data/api/apiClient";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";
import { text } from "@/data/api/api.utils";

const orderPageSize = 100;
const treePageSize = 20;
const eligibleStatuses = new Set([
  "CONFIRMED",
  "GROWING",
  "READY_TO_HARVEST",
]);

function formatTreeName(tree: { id: string; name?: string }) {
  return tree.name ?? tree.id;
}

export default function NewHarvestPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  const { orderId } = use(searchParams);
  const initialOrderId = typeof orderId === "string" ? orderId : "";
  const router = useRouter();
  const cache = useQueryClient();
  const orders = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, "harvest-create-options"],
    queryFn: async ({ signal }) => {
      const allOrders = [];
      for (let page = 1; ; page++) {
        const result = await getFarmerOrdersAPI(
          { page, size: orderPageSize, sortBy: "createdAt", sortDirection: "DESC" },
          signal,
        );
        allOrders.push(...result.data);
        if (!result.hasNext) return allOrders;
      }
    },
  });
  const eligible = orders.data?.filter((order) => order.id && eligibleStatuses.has(String(order.status))) ?? [];
  const [orderChoice, setOrderChoice] = useState(initialOrderId);
  const chosenOrder = eligible.find((order) => order.id === orderChoice);
  const orderDetail = useFarmerOrderQuery(orderChoice);
  const selectedOrder = orderDetail.data ?? chosenOrder;
  const group = selectedOrder?.adoptionKind === "TREE_GROUP" ? selectedOrder : undefined;
  const groupTreesUnsorted = Array.isArray(group?.adoptedTrees)
    ? group.adoptedTrees as { id: string; name: string }[]
    : Array.isArray(group?.adoptedTreeIds) ? group.adoptedTreeIds.map((id: string) => ({ id, name: id })) : [];
  const groupTrees = [...groupTreesUnsorted].sort((a, b) => formatTreeName(a).localeCompare(formatTreeName(b), "vi", { numeric: true, sensitivity: "base" }));
  const [files, setFiles] = useState<File[]>([]);
  const [treePage, setTreePage] = useState(1);
  const [treeInputs, setTreeInputs] = useState<Record<string, { fruitCount: string; yieldKg: string }>>({});
  const [camera, setCamera] = useState(false);
  const [fileError, setFileError] = useState("");
  const attempt = useRef<{ content: string; id: string } | null>(null);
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
          url = await uploadJournalMedia(file);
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
    const treeHarvests = groupTrees.map(({ id }) => ({
      treeId: id,
      fruitCount: Number(treeInputs[id]?.fruitCount ?? "0"),
      yieldKg: Number(treeInputs[id]?.yieldKg ?? "0"),
    })).filter(({ fruitCount, yieldKg }) => fruitCount > 0 || yieldKg > 0);
    if (group && !treeHarvests.some(({ yieldKg }) => yieldKg > 0)) {
      setFileError("Nhập khối lượng thu hoạch của ít nhất một cây trong đơn.");
      return;
    }
    setFileError("");
    const input = {
      orderId: String(data.get("orderId")),
      actualYieldKg: group ? treeHarvests.reduce((sum, row) => sum + row.yieldKg, 0) : Number(data.get("actualYieldKg")),
      actualFruitCount: group ? treeHarvests.reduce((sum, row) => sum + row.fruitCount, 0) : Number(data.get("actualFruitCount")),
      ...(group ? { treeHarvests } : {}), finalize: data.get("finalize") === "on",
      note: String(data.get("note") ?? "").trim(),
    };
    const content = JSON.stringify(input);
    if (attempt.current?.content !== content) attempt.current = { content, id: crypto.randomUUID() };
    create.mutate({ ...input, batchId: attempt.current.id });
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
            <label className="block text-sm font-bold"><span>Đơn nhận nuôi<RequiredMark /></span>
              <select name="orderId" required value={orderChoice} onChange={(event) => { setOrderChoice(event.target.value); setTreeInputs({}); setTreePage(1); }} className="mt-2 w-full rounded-lg border border-[#183f31]/20 py-2.5 ps-3 pe-10 font-normal">
                <option value="">Chọn đơn</option>
                {eligible.map((order) => {
                  const code = text(order.orderCode ?? order.code ?? order.id, "Đơn nhận nuôi");
                  const customer = text(order.customerName, "Chưa có tên khách");
                  const plotName = text(order.plotName, "Chưa có tên cây/lô");
                  return <option key={order.id} value={order.id}>{code} · {customer} · {plotName}</option>;
                })}
              </select>
            </label>
            {orderChoice && <section aria-label="Thông tin đối chiếu đơn nhận nuôi" className="space-y-3 rounded-lg border border-[#c6d7c7] bg-[#f6f9f3] p-4 text-sm">
              <h2 className="font-bold">Thông tin đơn để đối chiếu</h2>
              {orderDetail.isPending && <p role="status">Đang tải thông tin đơn…</p>}
              {orderDetail.isError && <p role="alert" className="text-red-700">Không tải được chi tiết đơn. <button type="button" className="underline" onClick={() => void orderDetail.refetch()}>Tải lại</button></p>}
              {selectedOrder && <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                <div><dt className="font-semibold">Mã đơn</dt><dd>{text(selectedOrder.orderCode ?? selectedOrder.code ?? selectedOrder.id)}</dd></div>
                <div><dt className="font-semibold">Khách hàng</dt><dd>{text(selectedOrder.customerName)}</dd></div>
                <div><dt className="font-semibold">Cây/lô</dt><dd>{text(selectedOrder.plotName ?? (selectedOrder.plot as Record<string, unknown> | undefined)?.name ?? (selectedOrder.plot as Record<string, unknown> | undefined)?.cropType)}</dd></div>
                <div><dt className="font-semibold">Phạm vi nhận nuôi</dt><dd>{group ? `${groupTrees.length} cây trong nhóm đơn` : selectedOrder.adoptionKind === "LOT" ? `Cả lô · ${Array.isArray(selectedOrder.adoptedTreeIds) ? selectedOrder.adoptedTreeIds.length : 0} cây` : "Một cây"}</dd></div>
                <div><dt className="font-semibold">Gói mùa vụ</dt><dd>{text(selectedOrder.planName)}</dd></div>
                <div><dt className="font-semibold">Giá trị đơn</dt><dd>{Number.isFinite(Number(selectedOrder.total)) ? `${Number(selectedOrder.total).toLocaleString("vi-VN")} ₫` : "—"}</dd></div>
              </dl>}
            </section>}
            {group ? <div className="space-y-3 rounded-md border border-[#c6d7c7] bg-[#edf4e9] p-3 text-sm">
              <h2 className="font-bold">Thực thu theo từng cây trong đơn</h2>
              <p>Để trống các cây chưa thu trong đợt này. Hiển thị theo thứ tự tên cây.</p>
              <p role="status">Cây {groupTrees.length ? (treePage - 1) * treePageSize + 1 : 0}–{Math.min(treePage * treePageSize, groupTrees.length)} trong {groupTrees.length}</p>
              {groupTrees.slice((treePage - 1) * treePageSize, treePage * treePageSize).map((tree) => <div key={tree.id} className="grid grid-cols-2 gap-2 border-t border-[#c6d7c7] pt-2">
                <strong className="col-span-2">{formatTreeName(tree)}</strong>
                <label>Số trái<input name={`fruit-${tree.id}`} type="number" min={0} max={1000000} step={1} value={treeInputs[tree.id]?.fruitCount ?? ""} onChange={(event) => setTreeInputs((current) => ({ ...current, [tree.id]: { ...current[tree.id], fruitCount: event.target.value, yieldKg: current[tree.id]?.yieldKg ?? "" } }))} className="block w-full rounded border bg-white p-2" /></label>
                <label>Khối lượng (kg)<input name={`kg-${tree.id}`} type="number" min={0} step="any" value={treeInputs[tree.id]?.yieldKg ?? ""} onChange={(event) => setTreeInputs((current) => ({ ...current, [tree.id]: { ...current[tree.id], fruitCount: current[tree.id]?.fruitCount ?? "", yieldKg: event.target.value } }))} className="block w-full rounded border bg-white p-2" /></label>
              </div>)}
              {groupTrees.length > treePageSize && <div className="flex items-center gap-3">
                <button type="button" disabled={treePage <= 1} onClick={() => setTreePage((page) => Math.max(1, page - 1))} className="rounded border px-3 py-1 disabled:opacity-40">Trang trước</button>
                <span>Trang {treePage}/{Math.ceil(groupTrees.length / treePageSize)}</span>
                <button type="button" disabled={treePage >= Math.ceil(groupTrees.length / treePageSize)} onClick={() => setTreePage((page) => Math.min(Math.ceil(groupTrees.length / treePageSize), page + 1))} className="rounded border px-3 py-1 disabled:opacity-40">Trang sau</button>
              </div>}
            </div> : <>
              <label className="block text-sm font-bold"><span>Số trái thực thu trong đợt này<RequiredMark /></span>
                <input name="actualFruitCount" type="number" required min={0} max={1000000} step={1} className="mt-2 w-full rounded-lg border border-[#183f31]/20 p-2.5 font-normal" />
              </label>
              <label className="block text-sm font-bold"><span>Khối lượng thực thu trong đợt này (kg)<RequiredMark /></span>
                <input name="actualYieldKg" type="number" required min="0.001" step="any" className="mt-2 w-full rounded-lg border border-[#183f31]/20 p-2.5 font-normal" />
              </label>
            </>}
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
            <label className="flex items-start gap-2 text-sm font-bold">
              <input type="checkbox" name="finalize" defaultChecked />
              Đây là đợt cuối. Chốt tổng sản lượng và chuyển sang kiểm định QA/QC.
            </label>
            <p className="text-sm text-[#536a5d]">Nếu còn đợt sau, bỏ chọn và ghi thêm đợt bằng cùng đơn hàng. Chỉ nhập số đã thu thực tế.</p>
            <button type="submit" disabled={camera || create.isPending} className="rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{create.isPending ? "Đang lưu…" : "Ghi nhận thu hoạch"}</button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
