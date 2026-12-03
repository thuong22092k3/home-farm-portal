"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { apiClient, portalHeaders } from "@/data/api/apiClient";
import { LoadingContent } from "@/components/loading-content";
import { text } from "@/data/api/api.utils";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

const options = { headers: portalHeaders("admin") };
const field = "mt-1 block w-full rounded border border-[#d8e1d3] p-2 font-normal";

export default function NewPartnerPage() {
  const router = useRouter();
  const cache = useQueryClient();
  const owners = useQuery({
    queryKey: ["admin-partner-owners"],
    queryFn: () => apiClient.get<{ id: string; name: string; email?: string }[]>("admin/partners/owners", options),
  });
  const create = useMutation({
    retry: false,
    mutationFn: (body: Record<string, unknown>) => apiClient.post<{ partner: { id: string } }>("admin/partners", body, options),
    onSuccess: async ({ partner }) => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.PARTNERS }),
        cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.APPROVALS }),
      ]);
      router.replace(`/admin/partners/${encodeURIComponent(partner.id)}`);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending || create.isSuccess) return;
    const data = new FormData(event.currentTarget);
    const body = Object.fromEntries([...data].map(([key, value]) => [key, String(value).trim()]));
    create.mutate({ ...body, certifications: body.certifications.split(",").map((value) => value.trim()).filter(Boolean) });
  }

  return <section className="mx-auto max-w-3xl space-y-5">
    <Link className="font-bold text-[#347858]" href="/admin/partners">← Nhà vườn và HTX</Link>
    <h1 className="text-3xl font-black">Thêm đối tác</h1>
    {owners.isPending ? <LoadingContent label="Đang tải tài khoản nhà vườn…" /> : owners.isError ?
      <p role="alert">Không tải được danh sách chủ vườn. <button type="button" className="underline" onClick={() => owners.refetch()}>Thử lại</button></p> :
      !owners.data.length ? <p>Chưa có tài khoản nhà vườn đang hoạt động để gán cho đối tác.</p> :
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-[#d8e1d3] bg-white p-6">
        <fieldset disabled={create.isPending || create.isSuccess} className="grid gap-4 text-sm font-bold sm:grid-cols-2">
          <label>Tên đối tác<input name="name" required maxLength={180} className={field} /></label>
          <label>Loại đối tác<select name="type" className={field}><option value="FARM">Nhà vườn</option><option value="COOPERATIVE">Hợp tác xã</option></select></label>
          <label>Chủ vườn<select name="ownerId" required defaultValue="" className={field}><option value="">Chọn chủ vườn</option>
            {owners.data.map((owner) => <option key={owner.id} value={owner.id}>{[owner.name, owner.email].filter(Boolean).join(" · ")}</option>)}</select></label>
          <label>Khu vực<input name="region" required maxLength={180} className={field} /></label>
          <label>Địa chỉ chi tiết<input name="address" maxLength={250} className={field} /></label>
          <label>Chứng nhận<input name="certifications" maxLength={250} placeholder="Phân cách bằng dấu phẩy" className={field} /></label>
        </fieldset>
        {create.isError && <p role="alert" className="text-red-700">{text(create.error.message, "Không tạo được đối tác.")}</p>}
        <p className="text-sm text-[#536a5d]">Hồ sơ mới sẽ xuất hiện trong Hàng chờ phê duyệt.</p>
        <button disabled={create.isPending || create.isSuccess} className="rounded-lg bg-[#153f30] px-5 py-3 font-bold text-white disabled:opacity-50">{create.isPending ? "Đang lưu…" : "Gửi duyệt"}</button>
      </form>}
  </section>;
}
