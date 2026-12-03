"use client";

import { BookOpenCheck } from "lucide-react";
import { useFarmerJournalQuery } from "@/data/api/farmer-journal/farmer-journal.hooks";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function JournalPage(){const query = useFarmerJournalQuery(); const plots = useFarmerPlotsQuery({ size: 100 }); return <FarmerOperationPage plots={plots.data?.data} endpoint={ENDPOINTS.FARMER.JOURNAL} query={query} icon={BookOpenCheck} eyebrow="Minh bạch canh tác" title="Nhật ký 1 chạm" description="Chọn lô, ghi hoạt động chăm sóc và đính kèm ảnh." action="Tạo nhật ký" actionHref="/journal/new" metrics={[{label:"Nhật ký trong danh sách"},{label:"Đã đồng bộ"},{label:"Chờ đồng bộ"},{label:"Đã phân tích AI"}]} featureTitle="Ghi một lần, khách hàng theo dõi cả mùa vụ" featureCopy="Xem các hoạt động chăm sóc đã ghi cho từng lô trồng."/>}
