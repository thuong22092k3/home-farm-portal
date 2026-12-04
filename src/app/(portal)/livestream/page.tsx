"use client";

import { Radio } from "lucide-react";
import { useFarmerLivestreamsQuery } from "@/data/api/farmer-livestreams/farmer-livestreams.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function LivestreamPage(){const { page, setPage } = useListPage(); const query = useFarmerLivestreamsQuery({ page, size: listPageSize }); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.LIVESTREAMS} query={query} onPageChange={setPage} icon={Radio} eyebrow="Kết nối trực tiếp" title="Livestream tại vườn" description="Lên lịch phát từ Facebook Page, giới thiệu cây còn trống và trả lời khách hàng ngay trong phiên." action="Tạo phiên live" actionHref="/livestream/new" metrics={[{label:"Phiên tháng này"},{label:"Lượt xem",tone:"blue"},{label:"Đơn từ live",tone:"green"},{label:"Cây còn trống"}]} featureTitle="Mang mùi đất và câu chuyện mùa vụ đến gần khách hàng" featureCopy="Liên kết Facebook Page được hiển thị trên User App; khách có thể xem, bình luận và chốt cây ngay trong phiên."/>}
