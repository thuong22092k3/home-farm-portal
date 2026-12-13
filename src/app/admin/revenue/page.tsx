"use client";

import { BadgeDollarSign } from "lucide-react";
import { useAdminRevenueQuery } from "@/data/api/admin-revenue/admin-revenue.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";

export default function Page(){const query = useAdminRevenueQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.REVENUE} query={query} icon={BadgeDollarSign} eyebrow="Kiếm tiền đa nguồn" title="Doanh thu và quảng cáo" description="Theo dõi phí nền tảng đã ghi sổ và danh sách chiến dịch quảng cáo đã lưu." metrics={[{label:"Phí nền tảng lũy kế"},{label:"Chiến dịch đã lưu"},{label:"Chiến dịch đang hoạt động"}]} sectionTitle="Chiến dịch quảng cáo" />}
