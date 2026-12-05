import type { ApiEntity } from "../types/base.type";

export type FarmerOrdersRES = ApiEntity[];

export type FarmerOrderDetail = ApiEntity & {
  status: string;
  paymentMethod?: string;
  plotId: string;
  adoptionKind?: "LOT" | "TREE" | "TREE_GROUP";
  adoptionLotId?: string;
  adoptionLotIds?: string[];
  adoptedTreeIds?: string[];
  adoptedTrees?: { id: string; name?: string; cropType?: string; lotName?: string }[];
  harvestId?: string;
  harvestActual?: { yieldKg: number; fruitCount?: number; batchCount: number; finalized: boolean };
  plot?: ApiEntity;
  payment?: ApiEntity;
};
