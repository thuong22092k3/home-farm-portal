import type { ApiEntity } from "../types/base.type";

export type FarmerFarm = { id: string; name: string; region?: string };

export type FarmerPlotRES = ApiEntity & {
  parentPlotId?: string | null;
  id: string;
  farmId: string;
  name?: string;
  treeCount?: number;
  parentLot?: ApiEntity;
  cropType: string;
  season: string;
  price: number;
  status: string;
  expectedHarvestAt?: string;
  kind?: "TREE" | "LOT";
  imageUrl?: string;
  imageUrls?: string[];
  farm?: ApiEntity;
  latestDiary?: ApiEntity;
  latestReading?: ApiEntity;
};

export type FarmerPlotsRES = FarmerPlotRES[];
