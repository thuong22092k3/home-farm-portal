"use client";

import { Map as MapIcon } from "lucide-react";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function TreesPage(){const { page, setPage } = useListPage(); const query = useFarmerPlotsQuery({ page, size: listPageSize }); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.PLOTS} query={query} onPageChange={setPage} icon={MapIcon} eyebrow="Vùng trồng" title="Cây và lô trồng" description="Theo dõi tình trạng nhận nuôi, giai đoạn sinh trưởng và sức khỏe của từng lô." action="Thêm cây hoặc lô" actionHref="/trees/new" metrics={[{label:"Hồ sơ cây và lô"},{label:"Đã nhận nuôi",tone:"green"},{label:"Sẵn sàng"},{label:"Cần kiểm tra",tone:"amber"}]} featureTitle="Bản đồ vườn giúp thấy ngay cây nào cần bạn" featureCopy="Mỗi lô gắn trạng thái nhận nuôi, nhật ký, cảm biến và lịch thu hoạch trong cùng một dòng dữ liệu." image="/images/lychee-orchard.jpg"/>}
