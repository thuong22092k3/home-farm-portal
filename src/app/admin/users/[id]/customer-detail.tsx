"use client";

import { RequiredMark } from "@/components/form-feedback";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, portalHeaders } from "@/data/api/apiClient";
import { formatDate, portalStatusLabel } from "@/data/api/api.utils";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";
import { LoadingContent } from "@/components/loading-content";

type Customer = {
  name: string;
  email: string;
  phone?: string;
  region?: string;
  address?: string;
  status: string;
  policyVersion?: string;
  policiesAcceptedAt?: string;
};
const fieldStyle = "rounded-lg border border-[#c9d5ca] bg-white px-3 py-2";

export function CustomerDetail({ id }: { id: string }) {
  const path = `admin/users/${encodeURIComponent(id)}`;
  const queryKey = ["admin-customer", id];
  const cache = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => apiClient.get<Customer>(path, { headers: portalHeaders("admin") }),
  });
  const save = useMutation({
    mutationFn: (changes: Partial<Customer>) =>
      apiClient.patch<Customer>(path, changes, { headers: portalHeaders("admin") }),
    onSuccess: (customer) => {
      cache.setQueryData(queryKey, customer);
      return cache.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN.USERS });
    },
  });

  const customer = query.data;
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/users" className="font-semibold underline">← Danh sách khách hàng</Link>
      <h1 className="text-3xl font-black">Hồ sơ khách hàng</h1>
      {query.isPending && <LoadingContent />}
      {query.isError && <p role="alert">Không tải được hồ sơ khách hàng. <button className="underline" type="button" onClick={() => void query.refetch()}>Thử lại</button></p>}
      {customer && <form className="grid gap-4 rounded-xl border bg-white p-6" onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        save.mutate({
          name: String(fields.get("name")),
          phone: String(fields.get("phone")),
          region: String(fields.get("region")),
          address: String(fields.get("address")),
        });
      }}>
        <p className="text-sm">Email đăng nhập <strong>{customer.email}</strong></p>
        <p className="text-sm">Trạng thái <strong>{portalStatusLabel(customer.status)}</strong></p>
        <label className="grid gap-1 text-sm font-semibold"><span>Họ và tên<RequiredMark /></span>
          <input key={customer.name} name="name" defaultValue={customer.name} className={fieldStyle} required maxLength={180} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Số điện thoại
          <input key={customer.phone} name="phone" type="tel" defaultValue={customer.phone} className={fieldStyle} maxLength={180} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Tỉnh / thành phố
          <input key={customer.region} name="region" defaultValue={customer.region} className={fieldStyle} maxLength={180} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Địa chỉ liên hệ
          <input key={customer.address} name="address" defaultValue={customer.address} className={fieldStyle} maxLength={240} />
        </label>
        <dl className="grid gap-3 rounded-md border border-[#d8e1d3] p-3 text-sm sm:grid-cols-2">
          <div><dt className="font-semibold">Phiên bản tài liệu đã đồng ý</dt><dd>{customer.policyVersion ?? "Chưa ghi nhận"}</dd></div>
          <div><dt className="font-semibold">Ngày xác nhận</dt><dd>{customer.policiesAcceptedAt ? formatDate(customer.policiesAcceptedAt) : "Chưa ghi nhận"}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={save.isPending} className="rounded-lg bg-[#153f30] px-4 py-2 text-white disabled:opacity-60">Lưu thay đổi</button>
          <button type="button" disabled={save.isPending} className="rounded-lg border px-4 py-2" onClick={() => {
            const deactivate = customer.status === "ACTIVE";
            if (deactivate && !window.confirm("Ngừng hoạt động tài khoản này? Khách hàng sẽ không thể đăng nhập.")) return;
            save.mutate({ status: deactivate ? "INACTIVE" : "ACTIVE" });
          }}>{customer.status === "ACTIVE" ? "Ngừng hoạt động" : "Kích hoạt lại"}</button>
        </div>
        {save.isSuccess && <p role="status">Đã cập nhật hồ sơ.</p>}
        {save.isError && <p role="alert" className="text-red-700">Không thể cập nhật hồ sơ. Kiểm tra quyền hoặc thử lại.</p>}
      </form>}
    </section>
  );
}
