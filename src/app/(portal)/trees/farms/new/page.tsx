"use client";

import { RequiredMark } from "@/components/form-feedback";
import { uploadJournalMedia } from "@/data/api/farmer-journal/farmer-journal.api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFarmerFarmAPI } from "@/data/api/farmer-plots/farmer-plots.api";

export default function Page() {
  const router = useRouter();
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: async (data: FormData) => {
      const photo = data.get("photo");
      return createFarmerFarmAPI({
        name: String(data.get("name") ?? ""),
        region: String(data.get("region") ?? ""),
        ...(photo instanceof File && photo.size > 0 ? { imageUrl: await uploadJournalMedia(photo) } : {}),
      });
    },
    onSuccess: async (farm) => {
      await cache.invalidateQueries({ queryKey: ["farmer-farms"] });
      router.replace(`/trees/new?farmId=${encodeURIComponent(farm.id)}&kind=LOT`);
    },
  });
  const field = "mt-1 block w-full rounded-md border border-[#cad7cb] px-3 py-2";
  return <section className="mx-auto max-w-3xl space-y-5">
    <Link className="text-sm font-semibold underline" href="/trees">← Cây và lô trồng</Link>
    <h1 className="text-3xl font-bold">Thêm nhà vườn</h1>
    <form className="space-y-4 rounded-md border bg-white p-5" onSubmit={(event) => {
      event.preventDefault();
      if (!create.isPending) create.mutate(new FormData(event.currentTarget));
    }}>
      <label className="block font-semibold"><span>Tên vườn<RequiredMark /></span><input className={field} name="name" maxLength={180} required /></label>
      <label className="block font-semibold"><span>Khu vực<RequiredMark /></span><input className={field} name="region" maxLength={180} required /></label>
      <label className="block font-semibold">Ảnh nhà vườn
        <input className={field} type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" />
      </label>
      {create.isError && <p className="text-red-700" role="alert">{create.error.message}</p>}
      <button disabled={create.isPending} className="rounded-md bg-[#153f30] px-4 py-2 font-semibold text-white disabled:opacity-50">
        {create.isPending ? "Đang lưu…" : "Lưu và thêm lô"}
      </button>
    </form>
  </section>;
}
