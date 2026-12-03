"use client";

import { Settings2 } from "lucide-react";
import { useAdminSettingsQuery } from "@/data/api/admin-settings/admin-settings.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const query = useAdminSettingsQuery(); return <AdminPage endpoint={ENDPOINTS.ADMIN.SETTINGS} query={query} icon={Settings2} eyebrow="Thiết lập nền tảng" title="Cấu hình hệ thống" description="Quản lý vai trò, ngưỡng cảnh báo, phí nền tảng, tích hợp thanh toán và thông báo." metrics={[{label:"Vai trò hệ thống"},{label:"Tích hợp hoạt động"},{label:"Luồng tự động",tone:"blue"},{label:"Thay đổi chờ áp dụng",tone:"amber"}]} sectionTitle="Nhóm cấu hình" />}
