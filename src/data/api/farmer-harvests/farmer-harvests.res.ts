import type { ApiEntity } from "../types/base.type";

export type FarmerHarvest = ApiEntity & {
  id: string;
  orderId: string;
  orderCode?: string;
  plotName?: string;
  actualYieldKg: number;
  actualFruitCount?: number;
  batches?: { id: string; actualYieldKg: number; actualFruitCount?: number; harvestedAt: string }[];
  harvestedAt: string;
  status: string;
  packedAt?: string;
  handedOverAt?: string;
  shipmentId?: string;
  orderStatus?: string;
};

export type FarmerHarvestsRES = {
  harvests: FarmerHarvest[];
  qualityChecks: ApiEntity[];
  upcomingPlots: ApiEntity[];
};

export function harvestStatus(harvest: FarmerHarvest) {
  if (harvest.orderStatus === "COMPLETED") return "Hoàn tất";
  if (harvest.handedOverAt) return "Đã bàn giao";
  if (harvest.status === "IN_PROGRESS") return "Đang thu hoạch";
  if (harvest.status === "QA_FAILED") return "Không đạt kiểm định";
  if (harvest.packedAt) return "Đã đóng gói";
  return harvest.status === "QA_PASSED" ? "Đạt kiểm định" : "Chờ kiểm định";
}
