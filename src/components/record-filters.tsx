"use client";

import { useState } from "react";

export function useRecordFilters(resetPage: (page: number) => void) {
  const [q, setQuery] = useState("");
  const [status, setStatusValue] = useState("");
  return {
    q,
    status,
    setQ(value: string) { setQuery(value); resetPage(1); },
    setStatus(value: string) { setStatusValue(value); resetPage(1); },
  };
}

export function matchesRecord(q: string, ...fields: unknown[]) {
  const normalize = (value: string) => value.toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/đ/g, "d");
  const searchable = normalize(fields.filter((field) => typeof field === "string").join(" "));
  return normalize(q.trim()).split(/\s+/u).every((word) => searchable.includes(word));
}

export const recordFilterField = "mt-1 block h-11 w-full rounded-md border border-[#cad7cb] bg-white px-3 text-sm font-normal text-[#183f31] placeholder:font-normal";

export function RecordFilters({ label, q, setQ, status, setStatus, options = [], optionLabel = "Trạng thái", children }: {
  label: string;
  q: string;
  setQ: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  optionLabel?: string;
  options?: readonly (readonly [string, string])[];
  children?: React.ReactNode;
}) {
  return <div className="my-4 flex flex-wrap items-end gap-3">
    <label className="min-w-[13rem] flex-1 text-xs font-medium">
      Tìm kiếm
      <input type="search" className={recordFilterField} placeholder={label} value={q} onChange={(e) => setQ(e.target.value)} />
    </label>
    {options.length > 0 && <label className="text-xs font-medium">
      {optionLabel}
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={recordFilterField}>
        <option value="">Tất cả</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>}
    {children}
  </div>;
}
