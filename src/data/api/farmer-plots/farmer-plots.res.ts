import type { ApiEntity } from "../types/base.type";

export type FarmerPlotRES = ApiEntity & {
  id: string;
  farmId: string;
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
