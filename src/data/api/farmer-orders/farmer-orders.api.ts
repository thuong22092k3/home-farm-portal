import { type BasePaginationRequest, type BasePaginationResponse } from '../types/base.type';
import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type FarmerOrdersREQ } from './farmer-orders.req';
import { type FarmerOrderDetail, type FarmerOrdersRES } from './farmer-orders.res';

export const getFarmerOrdersAPI = (params: BasePaginationRequest<FarmerOrdersREQ>, signal?: AbortSignal): Promise<BasePaginationResponse<FarmerOrdersRES>> =>
  apiClient.get(ENDPOINTS.FARMER.ORDERS, {
    headers: portalHeaders('farmer'),
    params: params,
    signal,
  });

export const getFarmerOrderAPI = (id: string, signal?: AbortSignal) =>
  apiClient.get<FarmerOrderDetail>(
    `${ENDPOINTS.FARMER.ORDERS}/${encodeURIComponent(id)}`,
    { headers: portalHeaders("farmer"), signal },
  );

export const confirmFarmerOrderAPI = (id: string) =>
  apiClient.patch(
    `${ENDPOINTS.FARMER.ORDERS}/${encodeURIComponent(id)}/confirm`,
    undefined,
    { headers: portalHeaders("farmer") },
  );

export const activateFarmerContractAPI = (orderId: string) =>
  apiClient.post(
    `/contracts/${encodeURIComponent(orderId)}/activate`,
    {},
    { headers: portalHeaders("farmer") },
  );

export const getNewFarmerOrdersAPI = (params: BasePaginationRequest<FarmerOrdersREQ>, signal?: AbortSignal) =>
  apiClient.get<BasePaginationResponse<FarmerOrdersRES>>(ENDPOINTS.FARMER.ORDERS + "/new", {
    headers: portalHeaders("farmer"),
    params,
    signal,
  });
