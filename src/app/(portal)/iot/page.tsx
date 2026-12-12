"use client";

import { RadioTower } from "lucide-react";
import { useFarmerIotQuery } from "@/data/api/farmer-iot/farmer-iot.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function IotPage() {
  const query = useFarmerIotQuery();
  return (
    <FarmerOperationPage
      endpoint={ENDPOINTS.FARMER.IOT}
      query={query}
      icon={RadioTower}
      eyebrow="Cảm biến thời gian thực"
      title="Trạm IoT"
      description="Theo dõi nhiệt độ, độ ẩm đất, pH và tình trạng kết nối của các trạm trong vườn."
      mode="iot"
      metrics={[
        { label: "Nhiệt độ đất" },
        { label: "Độ ẩm đất", tone: "blue" },
        { label: "pH đất" },
        { label: "Cảnh báo", tone: "amber" },
      ]}
      featureTitle="Theo dõi chỉ số tại vườn"
      featureCopy="Dữ liệu MQTT cập nhật mỗi 5 phút, tự động bổ sung vào nhật ký và cung cấp đầu vào cho dự báo sản lượng."
    />
  );
}
