"use client";

import { UsersRound } from "lucide-react";
import { useAdminUsersQuery } from "@/data/api/admin-users/admin-users.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const { page, setPage } = useListPage(); const query = useAdminUsersQuery({ page, size: listPageSize }); return <AdminPage endpoint={ENDPOINTS.ADMIN.USERS} query={query} onPageChange={setPage} icon={UsersRound} eyebrow="Tài khoản & phân quyền" title="Quản lý người dùng" description="Quản lý thông tin và trạng thái tài khoản do khách hàng tự đăng ký." metrics={[{label:"Tổng tài khoản"},{label:"Đang hoạt động"},{label:"Ngừng hoạt động",tone:"red"}]} sectionTitle="Danh sách khách hàng" />}
