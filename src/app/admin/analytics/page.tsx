"use client";

import { BarChart3 } from "lucide-react";
import { useAdminAnalyticsQuery } from "@/data/api/admin-analytics/admin-analytics.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const query = useAdminAnalyticsQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.ANALYTICS} query={query} icon={BarChart3} eyebrow="Dữ liệu quản trị" title="Báo cáo hệ thống" description="Theo dõi tăng trưởng, hiệu quả thuê bao, chất lượng vận hành và sức khỏe mạng lưới đối tác." metrics={[{label:"Thuê bao hoạt động"},{label:"Tỷ lệ giữ chân"},{label:"NPS",tone:"blue"},{label:"Churn",tone:"green"}]} sectionTitle="Bộ báo cáo" />}
