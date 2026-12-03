import { type BasePaginationRequest, type BasePaginationResponse } from '../types/base.type';
import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type FarmerPlotsREQ } from './farmer-plots.req';
import { type FarmerPlotsRES, type FarmerPlotRES } from './farmer-plots.res';

export const getFarmerPlotsAPI = (params: BasePaginationRequest<FarmerPlotsREQ>, signal?: AbortSignal): Promise<BasePaginationResponse<FarmerPlotsRES>> =>
  apiClient.get(ENDPOINTS.FARMER.PLOTS, {
    headers: portalHeaders('farmer'),
    params: params,
    signal,
  });

export type PlotFormValues = Pick<FarmerPlotRES, "farmId" | "cropType" | "season" | "price" | "kind" | "expectedHarvestAt" | "imageUrls">;

const options = { headers: portalHeaders("farmer") };
const plotUrl = (id: string) => ENDPOINTS.FARMER.PLOTS + "/" + encodeURIComponent(id);

export const getFarmerPlotAPI = (id: string) => apiClient.get<FarmerPlotRES>(plotUrl(id), options);
export const getFarmerFarmsAPI = () => apiClient.get<{ id: string; name: string }[]>("farmer/farms", options);
export const saveFarmerPlotAPI = (data: PlotFormValues, id?: string) => id
  ? apiClient.patch<FarmerPlotRES>(plotUrl(id), data, options)
  : apiClient.post<{ plot: FarmerPlotRES }>(ENDPOINTS.FARMER.PLOTS, data, options).then(({ plot }) => plot);
