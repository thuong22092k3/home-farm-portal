"use client";

import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { JournalPhoto } from "@/components/journal-photo";
import { StatusPill } from "@/components/farmer-page";
import { portalStatusLabel, text } from "@/data/api/api.utils";
import { useFarmerJournalQuery } from "@/data/api/farmer-journal/farmer-journal.hooks";
import { getFarmerPlotsAPI } from "@/data/api/farmer-plots/farmer-plots.api";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

export function JournalDetail({ id }: { id: string }) {
  const journal = useFarmerJournalQuery({ id });
  const entry = journal.data?.data.find((item) => item.id === id);
  const plotId = text(entry?.plotId, "");
  const plot = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "detail", plotId],
    enabled: Boolean(plotId),
    queryFn: async ({ signal }) => {
      const response = await getFarmerPlotsAPI({ id: plotId, page: 1, size: 20 }, signal);
      return response.data.find((item) => item.id === plotId) ?? null;
    },
  });
  const photos = Array.isArray(entry?.mediaUrls)
    ? [...new Set(entry.mediaUrls.filter((url): url is string => typeof url === "string" && /^https?:\/\//i.test(url) && URL.canParse(url)))]
    : [];
  const date = new Date(text(entry?.occurredAt ?? entry?.createdAt, ""));
  const time = Number.isNaN(date.getTime()) ? "Chưa cập nhật" :
    new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(date);

  return (
    <section className="mx-auto max-w-4xl">
      <Link href="/journal" className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Quay lại nhật ký
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">Chi tiết nhật ký</h1>
      {journal.isPending && <LoadingContent label="Đang tải nhật ký…" />}
      {journal.isError && <p role="alert" className="text-red-700">Không tải được nhật ký. <button type="button" onClick={() => journal.refetch()} className="underline">Thử lại</button></p>}
      {journal.isSuccess && !entry && <p role="status">Không tìm thấy nhật ký này.</p>}
      {entry && (
        <article className="rounded-2xl border border-[#183f31]/15 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">{portalStatusLabel(entry.activityType)}</h2>
            <StatusPill>{portalStatusLabel(entry.syncStatus)}</StatusPill>
          </div>
          <dl className="my-5 grid gap-4 border-y border-[#183f31]/10 py-4 text-sm sm:grid-cols-2">
            <div><dt className="font-bold">Lô trồng</dt><dd>{text(plot.data?.name ?? plot.data?.cropType, plot.isPending && plotId ? "Đang tải…" : "Chưa có tên lô")}</dd></div>
            <div><dt className="font-bold">Thời gian thực hiện</dt><dd>{time}</dd></div>
          </dl>
          {typeof entry.fruitCount === "number" && typeof entry.fruitCountImageUrl === "string" && (
            <p className="mb-5 rounded-lg bg-[#edf4e9] px-4 py-3 text-sm font-semibold text-[#28654c]">
              AI nhận diện {entry.fruitCount} quả trên cây trong <a className="underline" href={photos.find((photo) => photo === entry.fruitCountImageUrl)}>ảnh đã phân tích</a>.
            </p>
          )}
          {entry.aiAnalysisStatus === "FAILED" && <p className="mb-5 text-sm">Chưa phân tích được ảnh để đếm quả.</p>}
          <h3 className="font-bold">Nội dung</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{text(entry.description, "Chưa có nội dung.")}</p>
          {photos.length > 0 && (
            <div className="mt-6 space-y-3">
              <h3 className="font-bold">Tệp đính kèm</h3>
              {photos.map((src) => {
                const attachment = new URL(src);
                const file = attachment.pathname === "/api/journal-media" && attachment.searchParams.get("image")?.endsWith(".bin");
                return file ? (
                  <a key={src} href={src} className="block break-all text-sm font-semibold text-[#28654c] underline">
                    Tải tệp {attachment.searchParams.get("filename") || "đính kèm"}
                  </a>
                ) : <JournalPhoto key={src} src={src} />;
              })}
            </div>
          )}
        </article>
      )}
    </section>
  );
}
