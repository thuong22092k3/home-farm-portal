"use client";

import { BadgeDollarSign } from "lucide-react";
import { useAdminRevenueQuery } from "@/data/api/admin-revenue/admin-revenue.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";

export default function Page(){const query = useAdminRevenueQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.REVENUE} query={query} icon={BadgeDollarSign} eyebrow="Kiếm tiền đa nguồn" title="Doanh thu và quảng cáo" description="Phân tích doanh thu subscription, quảng cáo, phí giao dịch OCOP, trải nghiệm vườn và các dịch vụ bổ sung." action="Tạo chiến dịch quảng cáo" actionHref="/admin/revenue/new" metrics={[{label:"Doanh thu tháng 11"},{label:"Subscription",tone:"blue"},{label:"Quảng cáo"},{label:"ARPU",tone:"green"}]} sectionTitle="Chiến dịch quảng cáo và nguồn thu" />}
