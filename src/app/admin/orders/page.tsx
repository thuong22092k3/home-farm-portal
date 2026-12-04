"use client";

import { ListChecks } from "lucide-react";
import { useAdminOrdersQuery } from "@/data/api/admin-orders/admin-orders.hooks";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { AdminPage } from "@/components/admin-page";
export default function Page(){const { page, setPage } = useListPage(); const query = useAdminOrdersQuery({ page, size: listPageSize }); return <AdminPage endpoint={ENDPOINTS.ADMIN.ORDERS} query={query} onPageChange={setPage} icon={ListChecks} eyebrow="Giao dịch toàn nền tảng" title="Đơn hàng và thuê bao" description="Giám sát vòng đời đơn nhận nuôi, lịch giao nông sản, hoàn tiền và các trường hợp cần can thiệp." metrics={[{label:"Tổng số đơn trong danh sách"},{label:"Đang thực hiện"},{label:"Đã hoàn tất",tone:"blue"},{label:"Cần can thiệp",tone:"red"}]} sectionTitle="Đơn hàng gần đây" />}
