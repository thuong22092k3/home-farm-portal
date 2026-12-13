"use client";

import { RecordFilters, useRecordFilters } from "@/components/record-filters";
import { ScanSearch } from "lucide-react";
import { useFarmerAiQuery } from "@/data/api/farmer-ai/farmer-ai.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function AiPage() {
  const { page, setPage } = useListPage();
  const filters = useRecordFilters(setPage);
  const query = useFarmerAiQuery({
    page,
    size: listPageSize,
    q: filters.q,
    aiAnalysisStatus: filters.status,
  });
  return (
    <FarmerOperationPage
      filters={
        <RecordFilters
          {...filters}
          label="Tên lô hoặc nội dung nhật ký"
          options={[
            ["PENDING", "Chờ phân tích"],
            ["PROCESSING", "Đang phân tích"],
            ["COMPLETED", "Đã phân tích"],
            ["FAILED", "Cần thử lại"],
          ]}
        ></RecordFilters>
      }
      endpoint={ENDPOINTS.FARMER.AI}
      query={query}
      onPageChange={setPage}
      icon={ScanSearch}
      eyebrow="Computer Vision"
      title="Phân tích cây bằng AI"
      description="Xem kết quả đếm quả trên cây có múi từ ảnh Nhật ký 1 chạm."
      action="Thêm nhật ký có ảnh"
      actionHref="/journal/new"
      mode="ai"
      metrics={[
        { label: "Ảnh đã gửi" },
        { label: "Ảnh có kết quả đếm" },
        { label: "Đã được xác nhận" },
        { label: "Ảnh cần thử lại", tone: "amber" },
      ]}
      featureTitle="Đếm quả nhìn thấy trong ảnh"
      featureCopy="Mở ảnh nhật ký để xem số quả AI nhận diện trong ảnh đó."
      image="/images/lychee-orchard.jpg"
    />
  );
}
