import type { ApiEntity } from "../types/base.type";

export type FarmerOrdersRES = ApiEntity[];

export type FarmerOrderDetail = ApiEntity & {
  status: string;
  paymentMethod?: string;
  plotId: string;
  plot?: ApiEntity;
  payment?: ApiEntity;
};
