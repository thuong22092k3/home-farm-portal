"use client";

import { ClipboardCheck } from "lucide-react";
import { useFarmerOrdersQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";
import Link from "next/link";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export function OrdersList({ plotId, orderId }: { plotId?: string; orderId?: string }){const { page, setPage } = useListPage(); const query = useFarmerOrdersQuery({ page, size: listPageSize, plotId }); return <>{(plotId || orderId) && <div className="mx-auto mb-4 flex max-w-[1380px] flex-wrap items-center gap-4 text-sm"><span>Đang xem theo lô trồng</span>{orderId && <Link className="font-semibold underline" href={`/orders/${encodeURIComponent(orderId)}`}>Về đơn liên quan</Link>}<Link className="font-semibold underline" href="/orders">Xem tất cả</Link></div>}<FarmerOperationPage endpoint={ENDPOINTS.FARMER.ORDERS} query={query} onPageChange={setPage} icon={ClipboardCheck} eyebrow="Giai đoạn 01" title="Đơn nhận nuôi" description="Xác nhận đơn mới, giữ đúng cây khách chọn và chuẩn bị vùng trồng theo từng gói dịch vụ." action="Xem đơn mới" actionHref="/orders/new" metrics={[{label:"Chờ xác nhận"},{label:"Đang thực hiện"},{label:"Đã hoàn tất"},{label:"Giá trị đơn"}]} featureTitle="Xác nhận đúng cây, khởi tạo đúng niềm tin" featureCopy="Sau xác nhận, cây chuyển sang trạng thái đã nhận nuôi và khách nhận giấy chứng nhận cùng lịch chăm sóc đầu vụ."/></>}
