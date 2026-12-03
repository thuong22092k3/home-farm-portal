"use client";

import { Headphones } from "lucide-react";
import { useAdminSupportQuery } from "@/data/api/admin-support/admin-support.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const query = useAdminSupportQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.SUPPORT} query={query} icon={Headphones} eyebrow="Chăm sóc đa bên" title="Trung tâm hỗ trợ" description="Tiếp nhận yêu cầu từ khách hàng và nhà vườn, phân công xử lý và theo dõi SLA." action="Tạo yêu cầu" actionHref="/admin/support/new" metrics={[{label:"Đang mở",tone:"amber"},{label:"Trong SLA"},{label:"Ưu tiên cao",tone:"red"},{label:"CSAT",tone:"blue"}]} sectionTitle="Yêu cầu hỗ trợ" />}
