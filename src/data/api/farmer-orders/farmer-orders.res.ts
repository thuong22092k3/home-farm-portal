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
  farmName?: string;
  farm?: { id: string; name: string; region?: string };
  lots?: { id: string; name: string; cropType?: string; season?: string }[];
  lotNames?: string[];
  treeCount?: number;
  adoptedTrees?: { id: string; name?: string; cropType?: string; lotId?: string; lotName?: string }[];
  harvestId?: string;
  harvestActual?: { yieldKg: number; fruitCount?: number; batchCount: number; finalized: boolean };
  plot?: ApiEntity;
  payment?: ApiEntity;
};
