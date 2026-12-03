"use client";

import { LoadingContent } from "@/components/loading-content";

import { LayoutDashboard } from "lucide-react";
import { FarmerPageHeader, MetricStrip, WorkList } from "@/components/farmer-page";
import { useAdminDashboardQuery } from "@/data/api/admin-dashboard/admin-dashboard.hooks";
import { formatMoney } from "@/data/api/api.utils";

export default function AdminDashboardPage() {
  const query = useAdminDashboardQuery();
  const metrics = query.data?.metrics;
  return (
    <section className="mx-auto max-w-6xl">
      <FarmerPageHeader icon={LayoutDashboard} eyebrow="Toàn hệ thống" title="Tổng quan điều hành"
        description="Theo dõi giao dịch và các mục cần quản trị viên xử lý."
        action="Xem hàng chờ" actionHref="/admin/approvals" />
      {query.isPending && <LoadingContent label="Đang tải số liệu…" />}
      {query.isError && <p role="alert" className="mt-6">Không tải được số liệu. <button type="button" className="underline" onClick={() => query.refetch()}>Thử lại</button></p>}
      {metrics && (
        <>
          <MetricStrip items={[
            { label: "Người dùng hoạt động", value: String(metrics.activeUsers ?? 0) },
            { label: "Nhà vườn & HTX", value: String(metrics.partners ?? 0) },
            { label: "Tổng giá trị giao dịch", value: formatMoney(metrics.gmv) },
            { label: "Chờ phê duyệt", value: String(metrics.pendingApprovals ?? 0) },
          ]} />
          <div className="mt-6">
            <WorkList title="Vận hành" items={[
              { title: "Kiểm định thu hoạch", meta: "Tạo phiếu và lưu kết quả QA/QC", status: "QA/QC", href: "/admin/compliance" },
              { title: "Đơn hàng", meta: "Theo dõi đơn đang xử lý", status: String(metrics.activeOrders ?? 0), href: "/admin/orders" },
              { title: "Hỗ trợ", meta: "Yêu cầu đang mở", status: String(metrics.openSupportTickets ?? 0), href: "/admin/support" },
            ]} />
          </div>
        </>
      )}
    </section>
  );
}
