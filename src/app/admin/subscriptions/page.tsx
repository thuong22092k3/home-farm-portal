"use client";

import { Layers3 } from "lucide-react";
import { useAdminSubscriptionsQuery } from "@/data/api/admin-subscriptions/admin-subscriptions.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";

export default function Page(){const { page, setPage } = useListPage(); const query = useAdminSubscriptionsQuery({ page, size: listPageSize }); return <AdminPage endpoint={ENDPOINTS.ADMIN.SUBSCRIPTIONS} query={query} onPageChange={setPage} icon={Layers3} eyebrow="Sản phẩm định kỳ" title="Gói subscription" description="Thiết lập quyền lợi, chu kỳ, mức giá, cam kết sản lượng và theo dõi hiệu quả từng gói dịch vụ." action="Tạo gói mới" actionHref="/admin/subscriptions/new" metrics={[{label:"Thuê bao hoạt động"},{label:"MRR subscription",tone:"blue"},{label:"Tỷ lệ gia hạn"},{label:"Sắp hết hạn",tone:"amber"}]} sectionTitle="Thay đổi và chương trình giá" />}
