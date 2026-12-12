import type { ApiEntity } from "@/data/api/types/base.type";

export function unwrapPortalList(value: unknown): unknown {
  if (value && typeof value === "object" && "success" in value &&
      "data" in value && "totalItems" in value && Array.isArray(value.data)) {
    return value.data;
  }
  return value;
}

export function apiEntities(value:unknown):ApiEntity[]{
  if(Array.isArray(value)) return value.filter((item):item is ApiEntity=>Boolean(item)&&typeof item==="object");
  if(!value||typeof value!=="object") return [];
  return Object.values(value).flatMap((item)=>Array.isArray(item)?item:[]).filter((item):item is ApiEntity=>Boolean(item)&&typeof item==="object");
}
export function apiNumber(value:unknown){const number=Number(value??0);return Number.isFinite(number)?number:0;}
export function formatMoney(value:unknown){return new Intl.NumberFormat("vi-VN",{notation:"compact",maximumFractionDigits:1}).format(apiNumber(value))+"đ";}
export function formatDate(value:unknown){if(!value)return "Chưa cập nhật";const date=new Date(String(value));return Number.isNaN(date.getTime())?String(value):new Intl.DateTimeFormat("vi-VN").format(date);}
export function text(value:unknown,fallback="—"){return value===undefined||value===null||value===""?fallback:String(value);}

const displayLabels: Record<string, string> = {
  EXPIRED: "Đã hết hạn", SHIPPING: "Đang giao", DELIVERED: "Đã giao",
  REQUESTED: "Chờ duyệt", PROCESSING: "Đang xử lý", SUCCEEDED: "Thành công",
  PENDING_SYNC: "Chờ đồng bộ", LIVE: "Đang phát", SCHEDULED: "Đã lên lịch", ENDED: "Đã kết thúc",
  AWAITING_QA: "Chờ kiểm định", QA_PASSED: "Đạt kiểm định", QA_FAILED: "Không đạt kiểm định",
  IN_PROGRESS: "Đang thực hiện", ORDER_REVENUE: "Doanh thu đơn hàng",
  PLATFORM_FEE: "Phí nền tảng", REFUND_REVERSAL: "Điều chỉnh hoàn tiền", PAYOUT: "Giải ngân",
  HOME_DELIVERY: "Giao tận nhà", FARM_PICKUP: "Nhận tại vườn",
  COD: "Thanh toán khi nhận hàng", BANK_TRANSFER: "Chuyển khoản",
  LOT: "Nhận nuôi lô", TREE: "Nhận nuôi cây", TREE_GROUP: "Nhận nuôi nhóm cây",
  SKETCH_DRAFT: "Bản nháp", SKETCH_REMOVED: "Đã xóa khỏi bản đồ",
  PAID: "Chờ xác nhận", AWAITING_FARMER_CONFIRMATION: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận", COMPLETED: "Đã hoàn tất", CANCELLED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền", PENDING_PAYMENT: "Chờ thanh toán",
  WATERING: "Tưới nước", PLANTING: "Gieo trồng", FERTILIZING: "Bón phân",
  PEST_CHECK: "Kiểm tra sâu bệnh", OTHER: "Công việc khác",
  SYNCED: "Đã đồng bộ", PENDING: "Đang chờ", PENDING_APPROVAL: "Chờ phê duyệt",
  APPROVED: "Đã phê duyệt", REJECTED: "Đã từ chối",
  ACTIVE: "Đang hoạt động", INACTIVE: "Ngừng hoạt động",
  AVAILABLE: "Sẵn sàng nhận nuôi", ADOPTED: "Đã nhận nuôi", RESERVED: "Đã giữ chỗ",
  GROWING: "Đang chăm sóc", HARVESTED: "Đã thu hoạch", READY_TO_HARVEST: "Sẵn sàng thu hoạch",
  FULFILLING: "Đang giao nhận", DRAFT: "Bản nháp", FAILED: "Thất bại",
  OPEN: "Đang mở", CLOSED: "Đã đóng", RESOLVED: "Đã xử lý",
  FARM: "Nhà vườn", COOPERATIVE: "Hợp tác xã", HTX: "Hợp tác xã",
};

export function portalStatusLabel(value: unknown) {
  const code = text(value, "");
  return displayLabels[code] ?? (code && !/^[A-Z][A-Z0-9_]*$/.test(code) ? code : "Chưa cập nhật");
}


export function approvalTypeLabel(type: unknown, kind?: unknown) {
  switch (type) {
    case "PLOT": return kind === "TREE" ? "Mở nhận nuôi cây" : kind === "LOT" ? "Mở nhận nuôi lô trồng" : "Mở nhận nuôi cây/lô";
    case "FARMER_REGISTRATION": return "Đăng ký nhà vườn";
    case "PARTNER": return "Hồ sơ đối tác";
    case "LIVESTREAM": return "Nội dung livestream";
    case "PLAN": return "Gói nhận nuôi";
    default: return "Yêu cầu phê duyệt";
  }
}

export function approvalStatusLabel(status: unknown) {
  return status === "PENDING" ? "Chờ phê duyệt" : portalStatusLabel(status);
}

export function portalImageUrls(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter(
    (url): url is string => typeof url === "string" && (/^https?:\/\//i.test(url) && URL.canParse(url) || /^\/images\//.test(url)),
  ))] : [];
}
