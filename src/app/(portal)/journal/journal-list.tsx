"use client";

import { BookOpenCheck } from "lucide-react";
import { useFarmerJournalQuery } from "@/data/api/farmer-journal/farmer-journal.hooks";
import Link from "next/link";
import { listPageSize, useListPage } from "@/components/list-pagination";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export function JournalList({ plotId, orderId }: { plotId?: string; orderId?: string }){const { page, setPage } = useListPage(); const query = useFarmerJournalQuery({ page, size: listPageSize, plotId }); return <>{(plotId || orderId) && <div className="mx-auto mb-4 flex max-w-[1380px] flex-wrap items-center gap-4 text-sm"><span>Đang xem theo lô trồng</span>{orderId && <Link className="font-semibold underline" href={`/orders/${encodeURIComponent(orderId)}`}>Về đơn liên quan</Link>}<Link className="font-semibold underline" href="/journal">Xem tất cả</Link></div>}<FarmerOperationPage endpoint={ENDPOINTS.FARMER.JOURNAL} query={query} onPageChange={setPage} icon={BookOpenCheck} eyebrow="Minh bạch canh tác" title="Nhật ký 1 chạm" description="Chọn lô, ghi hoạt động chăm sóc và đính kèm ảnh." action="Tạo nhật ký" actionHref={`/journal/new?${new URLSearchParams({ ...(plotId ? { plotId } : {}), ...(orderId ? { orderId } : {}) })}`} metrics={[{label:"Nhật ký trong danh sách"},{label:"Đã đồng bộ"},{label:"Chờ đồng bộ"},{label:"Đã phân tích AI"}]} featureTitle="Ghi một lần, khách hàng theo dõi cả mùa vụ" featureCopy="Xem các hoạt động chăm sóc đã ghi cho từng lô trồng."/></>}
