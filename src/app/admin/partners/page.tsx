"use client";

import { Building2 } from "lucide-react";
import { useAdminPartnersQuery } from "@/data/api/admin-partners/admin-partners.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const { page, setPage } = useListPage(); const query = useAdminPartnersQuery({ page, size: listPageSize }); return <AdminPage endpoint={ENDPOINTS.ADMIN.PARTNERS} query={query} onPageChange={setPage} icon={Building2} eyebrow="Mạng lưới cung ứng" title="Nhà vườn và HTX" description="Quản lý hồ sơ pháp lý, vùng trồng, năng lực cung ứng và mức độ tuân thủ của từng đối tác." action="Thêm đối tác" actionHref="/admin/partners/new" metrics={[{label:"Đối tác hoạt động"},{label:"Vùng trồng"},{label:"Đạt VietGAP",tone:"blue"},{label:"Cần bổ sung hồ sơ",tone:"amber"}]} sectionTitle="Hồ sơ đối tác" />}
