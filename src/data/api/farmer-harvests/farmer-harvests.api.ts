import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type FarmerHarvest, type FarmerHarvestsRES } from './farmer-harvests.res';

export const getFarmerHarvestsAPI = (signal?: AbortSignal): Promise<FarmerHarvestsRES> =>
  apiClient.get(ENDPOINTS.FARMER.HARVESTS, {
    headers: portalHeaders('farmer'),
    signal,
  });

export const createFarmerHarvestAPI = (body: { orderId: string; actualYieldKg: number; imageUrls?: string[]; note?: string }) =>
  apiClient.post<FarmerHarvest>(ENDPOINTS.FARMER.HARVESTS, body, { headers: portalHeaders("farmer") });

export const updateHarvestProgressAPI = ({ id, step }: { id: string; step: "PACKED" | "HANDED_OVER" }) =>
  apiClient.patch<FarmerHarvest>(ENDPOINTS.FARMER.HARVESTS + "/" + encodeURIComponent(id) + "/progress",
    { step }, { headers: portalHeaders("farmer") });
