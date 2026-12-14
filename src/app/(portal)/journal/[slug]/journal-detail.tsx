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
  const [confirmationMessage, setConfirmationMessage] = useState("");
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
      await updateJournalAnalysis(id, "retry", {
        ...(input.file ? { imageUrl: await uploadJournalMedia(input.file) } : {}),
      });
      try {
        return await updateJournalAnalysis(id, "run", {});
      } catch (error) {
        const latest = await getJournalDetail(id);
        if (["PROCESSING", "COMPLETED"].includes(String(latest.aiAnalysisStatus))) return latest;
        throw error;
      }
    },
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.FARMER.JOURNAL,
      });
      setCorrected(null);
      setReplacement(null);
      if (typeof result.confirmedFruitCount === "number")
        setConfirmationMessage(
          `Đã lưu xác nhận: ${result.confirmedFruitCount} quả.`,
        );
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
  const historyRecords: Record<string, unknown>[] = Array.isArray(entry?.fruitAnalysisHistory)
    ? entry.fruitAnalysisHistory.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    : [];
  const hasCurrentRun = historyRecords.some((item) => item.id === entry?.fruitAnalysisId);
  const analysisRuns = [
    ...historyRecords,
    ...(typeof entry?.fruitCountImageUrl === "string" && !hasCurrentRun
      ? [{
          id: "current",
          imageUrl: entry.fruitCountImageUrl,
          status: entry.aiAnalysisStatus,
          startedAt: entry.updatedAt ?? entry.createdAt,
          fruitCount: entry.fruitCount,
          confirmedFruitCount: entry.confirmedFruitCount,
          annotatedImageUrl: entry.annotatedImageUrl,
          annotatedImageStatus: entry.annotatedImageStatus,
        }]
      : []),
  ].sort((left, right) => String(left.startedAt ?? "").localeCompare(String(right.startedAt ?? "")));
  const analyzedImageUrls = new Set(analysisRuns.map((run) => run.imageUrl).filter((url): url is string => typeof url === "string"));
  const photos = Array.isArray(entry?.mediaUrls)
    ? [
        ...new Set(
          entry.mediaUrls.filter(
            (url): url is string =>
              typeof url === "string" &&
              /^https?:\/\//i.test(url) &&
              URL.canParse(url) &&
              !analyzedImageUrls.has(url),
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
                <div className="space-y-2">
                  <p>Ảnh gốc hiện tại chưa phân tích thành công.</p>
                  <button
                    type="button"
                    disabled={analysis.isPending}
                    onClick={() => analysis.mutate({ file: null })}
                    className="rounded-md border border-amber-700 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {analysis.isPending ? "Đang thử lại…" : "Thử lại ảnh gốc này"}
                  </button>
                </div>
              )}
              {entry.aiAnalysisStatus === "COMPLETED" &&
                typeof entry.fruitCount === "number" && (
                  <p>
                    {entry.fruitCount === 0
                      ? "AI chưa nhận diện được quả"
                      : `AI nhận diện ${entry.fruitCount} quả`}{" "}
                    trong{" "}
                    <a className="underline" href={entry.fruitCountImageUrl}>
                      ảnh gốc đang phân tích
                    </a>
                    .
                  </p>
                )}
              {entry.aiAnalysisStatus === "COMPLETED" &&
                typeof entry.annotatedImageUrl !== "string" && (
                  <div className="space-y-2 text-amber-800">
                    <p role="status">
                      {entry.annotatedImageStatus === "UPLOAD_FAILED"
                        ? "AI đã đếm được quả nhưng không tải ảnh đánh dấu lên kho ảnh được. Kiểm tra quyền ghi S3 của API."
                        : entry.annotatedImageStatus === "NOT_RETURNED"
                          ? "Dịch vụ AI chưa trả ảnh đánh dấu. Hãy cập nhật dịch vụ fruit-inference rồi thử lại ảnh hiện tại."
                          : "Bản đếm hiện tại chưa tạo ảnh đánh dấu. Có thể chạy lại ảnh này để tạo bounding box."}
                    </p>
                    <button
                      type="button"
                      disabled={analysis.isPending}
                      onClick={() => analysis.mutate({ file: null })}
                      className="rounded-md border border-amber-700 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {analysis.isPending ? "Đang chạy lại…" : "Tạo ảnh đánh dấu từ ảnh hiện tại"}
                    </button>
                    <p className="text-xs">Kết quả cũ được giữ trong lịch sử; kết quả mới cần được xác nhận lại.</p>
                  </div>
                )}
              {analysisRuns.length > 0 && (
                <div className="space-y-3 border-t border-[#183f31]/15 pt-3">
                  <h4 className="font-semibold">Lịch sử ảnh theo từng lần phân tích</h4>
                  {analysisRuns.map((run, index) => {
                    const runImage = typeof run.imageUrl === "string" ? run.imageUrl : "";
                    const annotated = typeof run.annotatedImageUrl === "string" ? run.annotatedImageUrl : "";
                    const runStatus = String(run.status ?? "PENDING");
                    const isCurrentRun = run.id === entry.fruitAnalysisId || (!entry.fruitAnalysisId && run.id === "current");
                    const runCount = typeof run.fruitCount === "number" ? run.fruitCount : null;
                    return (
                      <article key={String(run.id ?? String(runImage) + index)} className={"space-y-3 rounded-md border bg-white/80 p-3 " + (isCurrentRun ? "border-[#28654c]" : "border-[#183f31]/15")}>
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          <span>Lần phân tích {index + 1}</span>
                          {isCurrentRun && <span className="rounded-full bg-[#e9f2e3] px-2 py-1 text-xs text-[#28654c]">Ảnh đang dùng</span>}
                          <span className="text-xs font-normal text-[#65766c]">
                            {runStatus === "COMPLETED" ? "Đã phân tích" : runStatus === "FAILED" ? "Phân tích thất bại" : runStatus === "PROCESSING" ? "Đang phân tích" : "Đang chờ phân tích"}
                          </span>
                          {runCount !== null && <span className="text-xs text-[#65766c]">· AI đếm {runCount} quả</span>}
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <figure className="min-w-0 space-y-2">
                            <figcaption className="text-xs font-semibold">Ảnh gốc tải lên</figcaption>
                            {runImage && <JournalPhoto src={runImage} alt={"Ảnh gốc lần phân tích " + (index + 1)} />}
                          </figure>
                          <figure className="min-w-0 space-y-2">
                            <figcaption className="text-xs font-semibold">Ảnh bounding box tương ứng</figcaption>
                            {annotated ? (
                              <JournalPhoto src={annotated} alt={"Ảnh bounding box của ảnh gốc lần " + (index + 1)} />
                            ) : (
                              <div className="grid min-h-32 place-items-center rounded-lg bg-[#edf3e6] p-4 text-center text-xs text-[#65766c]">
                                {runStatus === "FAILED"
                                  ? "Phân tích thất bại; lần này chưa có ảnh bounding box."
                                  : runStatus === "PROCESSING" || runStatus === "PENDING"
                                    ? "Đang xử lý ảnh này; kết quả sẽ hiện tại đây."
                                    : run.annotatedImageStatus === "UPLOAD_FAILED"
                                      ? "Đã đếm quả nhưng tải ảnh đánh dấu lên S3 thất bại."
                                      : run.annotatedImageStatus === "NOT_RETURNED"
                                        ? "Dịch vụ không trả ảnh đánh dấu cho lần phân tích này."
                                        : "Lần phân tích này chưa có ảnh bounding box."}
                              </div>
                            )}
                          </figure>
                        </div>
                        {typeof run.confirmedFruitCount === "number" && (
                          <p className="text-xs text-emerald-800">Đã xác nhận {run.confirmedFruitCount} quả cho ảnh gốc lần này.</p>
                        )}
                      </article>
                    );
                  })}
                  <p className="text-xs text-[#65766c]">Ảnh gốc và ảnh đánh dấu được ghép theo từng lần phân tích. Kết quả cũ vẫn nằm trong lịch sử khi tải ảnh mới.</p>
                </div>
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
                        onChange={(event) => {
                          setCorrected(event.target.value);
                          setConfirmationMessage("");
                        }}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={
                        analysis.isPending ||
                        (typeof entry.confirmedFruitCount === "number" &&
                          Number(corrected ?? count) ===
                            entry.confirmedFruitCount)
                      }
                      className="rounded bg-[#153f30] px-3 py-2 font-semibold text-white"
                    >
                      {analysis.isPending
                        ? "Đang lưu…"
                        : typeof entry.confirmedFruitCount === "number" &&
                            Number(corrected ?? count) ===
                              entry.confirmedFruitCount
                          ? "Đã xác nhận"
                          : typeof entry.confirmedFruitCount === "number"
                            ? "Lưu hiệu chỉnh"
                            : "Xác nhận số đếm"}
                    </button>
                  </form>
                  <div className="grid grid-cols-1 gap-x-3 gap-y-1 rounded-md border border-[#183f31]/15 bg-white/70 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <label className="grid min-w-0 gap-1.5">
                      <span className="font-semibold">Chọn ảnh mới để phân tích</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={analysis.isPending}
                        onChange={(event) => setReplacement(event.target.files?.[0] ?? null)}
                        className="w-full min-w-0 rounded-md border border-[#183f31]/25 bg-white p-2 text-sm file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-[#e9f2e3] file:px-3 file:py-2 file:font-semibold file:text-[#153f30]"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={analysis.isPending || !replacement}
                      onClick={() => analysis.mutate({ file: replacement })}
                      className="mt-1 min-h-[52px] rounded-md border border-[#153f30] bg-[#153f30] px-4 py-2.5 font-semibold text-white hover:bg-[#20533f] disabled:cursor-not-allowed disabled:border-gray-300 disabled:bg-gray-200 disabled:text-gray-500 sm:self-end"
                    >
                      {analysis.isPending ? "Đang phân tích…" : "Đếm ảnh mới"}
                    </button>
                    <span className="text-xs text-[#65766c]">
                      {replacement ? `Đã chọn: ${replacement.name}` : "Chọn tệp trước; nút đếm sẽ bật sau khi chọn ảnh."}
                    </span>
                  </div>
                  {confirmationMessage && (
                    <p role="status" className="text-emerald-800">
                      {confirmationMessage}
                    </p>
                  )}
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
