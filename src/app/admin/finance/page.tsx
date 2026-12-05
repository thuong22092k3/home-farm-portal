"use client";

import { RefundQueue } from "./refund-queue";
import { CircleDollarSign } from "lucide-react";
import { useAdminFinanceQuery } from "@/data/api/admin-finance/admin-finance.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const query = useAdminFinanceQuery(); return <><AdminPage endpoint={ENDPOINTS.ADMIN.FINANCE} query={query} icon={CircleDollarSign} eyebrow="Thanh toán & đối soát" title="Tài chính hệ thống" description="Theo dõi GMV, phí nền tảng, hoàn tiền và lịch giải ngân cho toàn bộ nhà vườn đối tác." metrics={[{label:"GMV tháng 11"},{label:"Doanh thu nền tảng",tone:"blue"},{label:"Chờ giải ngân",tone:"amber"},{label:"Giao dịch lỗi",tone:"red"}]} sectionTitle="Đợt đối soát và giao dịch" /><RefundQueue /></>}
