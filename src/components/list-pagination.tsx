"use client";

import { useState } from "react";

export const listPageSize = 12;

type PageMeta = { page: number; totalPages: number; totalItems: number };

export function pageMeta(value: unknown): PageMeta | undefined {
  if (!value || typeof value !== "object") return;
  if ("page" in value && typeof value.page === "number" &&
      "totalPages" in value && typeof value.totalPages === "number" &&
      "totalItems" in value && typeof value.totalItems === "number")
    return { page: value.page, totalPages: value.totalPages, totalItems: value.totalItems };
}

export function useListPage() {
  const [page, setPage] = useState(1);
  return { page, setPage };
}

export function useLocalPage<T>(items: T[]) {
  const { page, setPage } = useListPage();
  const totalPages = Math.ceil(items.length / listPageSize);
  const current = Math.min(page, Math.max(1, totalPages));
  const start = (current - 1) * listPageSize;
  return {
    items: items.slice(start, start + listPageSize),
    pagination: { page: current, totalPages, totalItems: items.length },
    setPage,
  };
}

export function ListPagination({ pagination, onPageChange }: {
  pagination?: PageMeta;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || (pagination.totalPages < 2 && pagination.page === 1)) return null;
  const { page, totalPages, totalItems } = pagination;
  const button = "rounded-lg border border-[#183f31]/20 bg-white px-3 py-2 font-semibold disabled:opacity-40";
  return (
    <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span aria-live="polite">Trang {page} / {Math.max(1, totalPages)} · {totalItems} mục</span>
      <div className="flex gap-2">
        <button type="button" className={button} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Trang trước</button>
        <button type="button" className={button} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Trang sau</button>
      </div>
    </nav>
  );
}
