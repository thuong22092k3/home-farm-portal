"use client";

import { ScanSearch } from "lucide-react";
import { useFarmerAiQuery } from "@/data/api/farmer-ai/farmer-ai.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function AiPage(){const query = useFarmerAiQuery(); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.AI} query={query} icon={ScanSearch} eyebrow="Computer Vision" title="Phân tích cây bằng AI" description="Xem kết quả đếm quả trên cây có múi từ ảnh Nhật ký 1 chạm." action="Thêm nhật ký có ảnh" actionHref="/journal/new" mode="ai" metrics={[{label:"Ảnh đã phân tích"},{label:"Ảnh có kết quả đếm"},{label:"Đã được xác nhận"},{label:"Cảnh báo sớm",tone:"amber"}]} featureTitle="Đếm quả nhìn thấy trong ảnh" featureCopy="Mở ảnh nhật ký để xem số quả AI nhận diện trong ảnh đó." image="/images/lychee-orchard.jpg"/>}
