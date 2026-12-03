"use client";

import { ScanSearch } from "lucide-react";
import { useFarmerAiQuery } from "@/data/api/farmer-ai/farmer-ai.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function AiPage(){const query = useFarmerAiQuery(); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.AI} query={query} icon={ScanSearch} eyebrow="Computer Vision" title="Phân tích cây bằng AI" description="Đếm quả, nhận diện giai đoạn sinh trưởng và gợi ý kiểm tra dấu hiệu sâu bệnh từ ảnh vườn." action="Phân tích ảnh" actionHref="/ai/new" mode="ai" metrics={[{label:"Ảnh đã phân tích"},{label:"Quả ước tính"},{label:"Sản lượng dự báo"},{label:"Cảnh báo sớm",tone:"amber"}]} featureTitle="18 quả được nhận diện trên tán cây" featureCopy="Kết quả AI là tín hiệu hỗ trợ. Nhà vườn vẫn xác nhận thực địa trước khi tạo cảnh báo cho khách hàng." image="/images/lychee-orchard.jpg"/>}
