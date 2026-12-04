"use client";

import { BadgeCheck } from "lucide-react";
import { useAdminApprovalsQuery } from "@/data/api/admin-approvals/admin-approvals.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const { page, setPage } = useListPage(); const query = useAdminApprovalsQuery({ page, size: listPageSize }); return <AdminPage endpoint={ENDPOINTS.ADMIN.APPROVALS} query={query} onPageChange={setPage} icon={BadgeCheck} eyebrow="Kiểm duyệt tập trung" title="Hàng chờ phê duyệt" description="Mở từng hồ sơ để duyệt đăng ký nhà vườn, đối tác, cây và lô mở nhận nuôi, livestream hoặc gói nhận nuôi." metrics={[{label:"Tổng hàng chờ",tone:"amber"},{label:"Hồ sơ đối tác",tone:"red"},{label:"Cây & lô chờ duyệt"},{label:"Nội dung truyền thông",tone:"blue"}]} sectionTitle="Hồ sơ phê duyệt" />}
