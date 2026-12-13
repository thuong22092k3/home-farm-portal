"use client";

import { BarChart3 } from "lucide-react";
import { useAdminAnalyticsQuery } from "@/data/api/admin-analytics/admin-analytics.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const query = useAdminAnalyticsQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.ANALYTICS} query={query} icon={BarChart3} eyebrow="Dữ liệu quản trị" title="Báo cáo hệ thống" description="Tổng hợp hợp đồng, đơn hàng, nhật ký và kết quả kiểm định trên hệ thống." metrics={[{label:"Hợp đồng đang hiệu lực"},{label:"Tỷ lệ đơn hoàn tất"},{label:"Nhật ký chăm sóc"},{label:"Lượt đạt kiểm định"}]} />}
