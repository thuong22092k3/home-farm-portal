"use client";

import { ClipboardCheck } from "lucide-react";
import { useFarmerOrdersQuery } from "@/data/api/farmer-orders/farmer-orders.hooks";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function OrdersPage(){const query = useFarmerOrdersQuery(); const plots = useFarmerPlotsQuery({ size: 100 }); return <FarmerOperationPage plots={plots.data?.data} endpoint={ENDPOINTS.FARMER.ORDERS} query={query} icon={ClipboardCheck} eyebrow="Giai đoạn 01" title="Đơn nhận nuôi" description="Xác nhận đơn mới, giữ đúng cây khách chọn và chuẩn bị vùng trồng theo từng gói dịch vụ." action="Xem đơn mới" actionHref="/orders/new" metrics={[{label:"Chờ xác nhận"},{label:"Đang thực hiện"},{label:"Đã hoàn tất"},{label:"Giá trị đơn"}]} featureTitle="Xác nhận đúng cây, khởi tạo đúng niềm tin" featureCopy="Sau xác nhận, cây chuyển sang trạng thái đã nhận nuôi và khách nhận giấy chứng nhận cùng lịch chăm sóc đầu vụ."/>}
