"use client";

import { ChartNoAxesCombined } from "lucide-react";
import { useFarmerReportsQuery } from "@/data/api/farmer-reports/farmer-reports.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function ReportsPage(){const query = useFarmerReportsQuery(); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.REPORTS} query={query} icon={ChartNoAxesCombined} eyebrow="Hiệu quả vận hành" title="Báo cáo mùa vụ" description="Đối chiếu sản lượng, doanh thu, tần suất nhật ký và tiến độ giao hàng theo lô." metrics={[{label:"Sản lượng thực tế"},{label:"Doanh thu",tone:"green"},{label:"Nhật ký đúng hạn",tone:"blue"},{label:"Giao đúng hẹn"}]} featureTitle="Dự báo để hành động, báo cáo để cải thiện" featureCopy="Kết hợp lịch sử mùa vụ, IoT và tiến độ thực tế để phát hiện sớm chênh lệch sản lượng và rủi ro giao hàng."/>}
