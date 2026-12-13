"use client";

import { RequiredMark } from "@/components/form-feedback";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { JournalPhoto } from "@/components/journal-photo";
import { StatusPill } from "@/components/farmer-page";
import { portalStatusLabel, text } from "@/data/api/api.utils";
import {
  editJournal,
  getJournalDetail,
  updateJournalAnalysis,
  uploadJournalMedia,
} from "@/data/api/farmer-journal/farmer-journal.api";
import { growthStages } from "@/data/api/farmer-journal/growth-stage";
import { getFarmerPlotsAPI } from "@/data/api/farmer-plots/farmer-plots.api";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export function JournalDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const queryKey = [...QUERY_KEYS.FARMER.JOURNAL, "detail", id];
  const journal = useQuery({
    queryKey,
    queryFn: ({ signal }) => getJournalDetail(id, signal),
    refetchInterval: ({ state }) =>
      state.data?.aiAnalysisStatus === "PROCESSING" ? 3000 : false,
  });
  const entry = journal.data;
  const processing = entry?.aiAnalysisStatus === "PROCESSING";
  const leaseExpired =
    processing &&
    typeof entry.analysisLeaseUntil === "number" &&
    // eslint-disable-next-line react-hooks/purity
    entry.analysisLeaseUntil <= Date.now();
  const readyToRun = entry?.aiAnalysisStatus === "PENDING" || leaseExpired;
  const [draft, setDraft] = useState<string | null>(null);
  const edit = useMutation({
    mutationFn: (description: string) => editJournal(id, description),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.FARMER.JOURNAL,
      });
      setDraft(null);
    },
  });
  const [corrected, setCorrected] = useState<string | null>(null);
  const [replacement, setReplacement] = useState<File | null>(null);
  const analysis = useMutation({
    mutationFn: async (
      input: { count: number } | { file: File | null } | { run: true },
    ) => {
      if ("run" in input) return updateJournalAnalysis(id, "run", {});
      if ("count" in input)
        return updateJournalAnalysis(id, "confirm", {
          confirmedFruitCount: input.count,
          fruitCount: entry?.fruitCount ?? null,
          imageUrl: entry?.fruitCountImageUrl,
        });
      return updateJournalAnalysis(id, "retry", {
        ...(input.file
          ? { imageUrl: await uploadJournalMedia(input.file) }
          : {}),
      });
    },
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.FARMER.JOURNAL,
      });
      setCorrected(null);
      setReplacement(null);
    },
  });
  const stage = growthStages[entry?.growthStage as keyof typeof growthStages];
  const count =
    typeof entry?.confirmedFruitCount === "number"
      ? entry.confirmedFruitCount
      : typeof entry?.fruitCount === "number"
        ? entry.fruitCount
        : undefined;
  function confirmCount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = corrected ?? (count === undefined ? "" : String(count));
    if (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)))
      analysis.mutate({ count: Number(value) });
  }
  const plotId = text(entry?.plotId, "");
  const plot = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "detail", plotId],
    enabled: Boolean(plotId),
    queryFn: async ({ signal }) => {
      const response = await getFarmerPlotsAPI(
        { id: plotId, page: 1, size: 20 },
        signal,
      );
      return response.data.find((item) => item.id === plotId) ?? null;
    },
  });
  const photos = Array.isArray(entry?.mediaUrls)
    ? [
        ...new Set(
          entry.mediaUrls.filter(
            (url): url is string =>
              typeof url === "string" &&
              /^https?:\/\//i.test(url) &&
              URL.canParse(url),
          ),
        ),
      ]
    : [];
  const date = new Date(text(entry?.occurredAt ?? entry?.createdAt, ""));
  const time = Number.isNaN(date.getTime())
    ? "Chưa cập nhật"
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);

  return (
    <section className="mx-auto max-w-[1440px]">
      <Link
        href={
          plotId ? `/journal?plotId=${encodeURIComponent(plotId)}` : "/journal"
        }
        className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Quay lại nhật ký
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">
        Chi tiết nhật ký
      </h1>
      {journal.isPending && <LoadingContent label="Đang tải nhật ký…" />}
      {journal.isError && (
        <p role="alert" className="text-red-700">
          Không tải được nhật ký.{" "}
          <button
            type="button"
            onClick={() => journal.refetch()}
            className="underline"
          >
            Thử lại
          </button>
        </p>
      )}
      {journal.isSuccess && !entry && (
        <p role="status">Không tìm thấy nhật ký này.</p>
      )}
      {entry && (
        <article className="rounded-2xl border border-[#183f31]/15 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">
              {portalStatusLabel(entry.activityType)}
            </h2>
            <StatusPill>{portalStatusLabel(entry.syncStatus)}</StatusPill>
          </div>
          <dl className="my-5 grid gap-4 border-y border-[#183f31]/10 py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-bold">Lô trồng</dt>
              <dd>
                {text(
                  plot.data?.name ?? plot.data?.cropType,
                  plot.isPending && plotId ? "Đang tải…" : "Chưa có tên lô",
                )}
              </dd>
            </div>
            <div>
              <dt className="font-bold">Thời gian thực hiện</dt>
              <dd>{time}</dd>
            </div>
          </dl>
          {stage && (
            <p className="mb-4 text-sm">
              <strong>Giai đoạn cây</strong> · {stage}
            </p>
          )}
          {typeof entry.fruitCountImageUrl === "string" && (
            <section className="mb-5 space-y-3 rounded-lg bg-[#edf4e9] p-4 text-sm">
              <h3 className="font-bold">Đếm quả trong ảnh</h3>
              {readyToRun && (
                <button
                  type="button"
                  disabled={analysis.isPending}
                  onClick={() => analysis.mutate({ run: true })}
                  className="rounded bg-[#153f30] px-3 py-2 font-semibold text-white"
                >
                  {analysis.isPending ? "Đang dự đoán…" : "Dự đoán số quả"}
                </button>
              )}
              {processing && !leaseExpired && (
                <p role="status">Đang phân tích ảnh.</p>
              )}
              {entry.aiAnalysisStatus === "FAILED" && (
                <p>
                  Chưa phân tích được ảnh. Bạn có thể thử lại hoặc nhập số đếm
                  thủ công.
                </p>
              )}
              {entry.aiAnalysisStatus === "COMPLETED" &&
                typeof entry.fruitCount === "number" && (
                  <p>
                    {entry.fruitCount === 0
                      ? "AI chưa nhận diện được quả"
                      : `AI nhận diện ${entry.fruitCount} quả`}{" "}
                    trong{" "}
                    <a className="underline" href={entry.fruitCountImageUrl}>
                      ảnh đã chọn
                    </a>
                    .
                  </p>
                )}
              {entry.aiAnalysisStatus === "COMPLETED" &&
                typeof entry.annotatedImageUrl === "string" && (
                  <figure className="space-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.annotatedImageUrl}
                      alt={`Ảnh YOLO đánh dấu ${entry.fruitCount ?? 0} quả được nhận diện`}
                      className="max-h-[32rem] w-full rounded-md object-contain"
                    />
                    <figcaption className="text-xs text-[#65766c]">
                      Khung xanh là các quả YOLO nhận diện; ảnh gốc vẫn được giữ
                      để đối chiếu.
                    </figcaption>
                  </figure>
                )}
              {entry.aiAnalysisStatus === "COMPLETED" &&
                typeof entry.annotatedImageUrl !== "string" && (
                  <p role="status" className="text-amber-800">
                    Đã đếm được quả nhưng chưa có ảnh đánh dấu. Kiểm tra quyền
                    S3 PutObject và cập nhật dịch vụ ONNX.
                  </p>
                )}
              {typeof entry.confirmedFruitCount === "number" && (
                <p role="status">
                  Đã xác nhận {entry.confirmedFruitCount} quả nhìn thấy trong
                  ảnh.
                </p>
              )}
              {["FAILED", "COMPLETED"].includes(
                String(entry.aiAnalysisStatus),
              ) && (
                <>
                  <form
                    onSubmit={confirmCount}
                    className="flex flex-wrap items-end gap-2"
                  >
                    <label className="grid gap-1">
                      <span>
                        Số quả nhìn thấy
                        <RequiredMark />
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        required
                        className="w-36 rounded border bg-white p-2"
                        value={corrected ?? count ?? ""}
                        onChange={(event) => setCorrected(event.target.value)}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={analysis.isPending}
                      className="rounded bg-[#153f30] px-3 py-2 font-semibold text-white"
                    >
                      Xác nhận số đếm
                    </button>
                    {entry.aiAnalysisStatus === "FAILED" && (
                      <button
                        type="button"
                        disabled={analysis.isPending}
                        onClick={() => analysis.mutate({ file: null })}
                        className="px-2 py-2 underline"
                      >
                        Thử lại
                      </button>
                    )}
                  </form>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="grid gap-1">
                      Đổi ảnh phân tích
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={analysis.isPending}
                        onChange={(event) =>
                          setReplacement(event.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    <button
                      type="button"
                      disabled={analysis.isPending || !replacement}
                      onClick={() => analysis.mutate({ file: replacement })}
                      className="underline disabled:opacity-50"
                    >
                      Đếm ảnh mới
                    </button>
                  </div>
                </>
              )}
              {analysis.isError && (
                <p role="alert" className="text-red-700">
                  Không cập nhật được kết quả. Kiểm tra ảnh hoặc tải lại trang
                  rồi thử lại.
                </p>
              )}
            </section>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              className="font-semibold underline"
              href={
                typeof entry.orderId === "string"
                  ? `/orders/${encodeURIComponent(entry.orderId)}`
                  : `/orders?plotId=${encodeURIComponent(plotId)}`
              }
            >
              {typeof entry.orderId === "string"
                ? "Mở đơn liên quan"
                : "Xem các đơn của lô"}
            </Link>
            <Link
              className="font-semibold underline"
              href={`/journal/new?${new URLSearchParams({ plotId, ...(typeof entry.orderId === "string" ? { orderId: entry.orderId } : {}) })}`}
            >
              Thêm nhật ký cho lô
            </Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <h3 className="font-bold">Nội dung</h3>
            {draft === null && (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => setDraft(text(entry.description, ""))}
              >
                Sửa nội dung
              </button>
            )}
          </div>
          {draft === null ? (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
              {text(entry.description, "Chưa có nội dung.")}
            </p>
          ) : (
            <form
              className="mt-2 space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.trim()) edit.mutate(draft);
              }}
            >
              <label className="block text-sm font-semibold">
                <span>
                  Nội dung nhật ký
                  <RequiredMark />
                </span>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={draft}
                  disabled={edit.isPending}
                  onChange={(event) => setDraft(event.target.value)}
                  className="w-full rounded border p-3"
                />
              </label>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={edit.isPending || !draft.trim()}
                  className="rounded bg-[#153f30] px-3 py-2 text-white"
                >
                  Lưu nội dung
                </button>
                <button
                  type="button"
                  disabled={edit.isPending}
                  onClick={() => setDraft(null)}
                  className="underline"
                >
                  Hủy
                </button>
              </div>
              {edit.isError && (
                <p role="alert" className="text-red-700">
                  Chưa lưu được nội dung. Thử lại.
                </p>
              )}
            </form>
          )}
          {photos.length > 0 && (
            <div className="mt-6 space-y-3">
              <h3 className="font-bold">Tệp đính kèm</h3>
              {photos.map((src) => {
                const attachment = new URL(src);
                const file =
                  attachment.pathname === "/api/journal-media" &&
                  attachment.searchParams.get("image")?.endsWith(".bin");
                return file ? (
                  <a
                    key={src}
                    href={src}
                    className="block break-all text-sm font-semibold text-[#28654c] underline"
                  >
                    Tải tệp{" "}
                    {attachment.searchParams.get("filename") || "đính kèm"}
                  </a>
                ) : (
                  <JournalPhoto key={src} src={src} />
                );
              })}
            </div>
          )}
        </article>
      )}
    </section>
  );
}
