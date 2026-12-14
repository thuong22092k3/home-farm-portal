"use client";

import type { FarmerOrderDetail } from "./farmer-orders.res";
import type { BasePaginationRequest } from "../types/base.type";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";
import { activateFarmerContractAPI, confirmFarmerOrderAPI, getFarmerOrderAPI, getFarmerOrdersAPI, getNewFarmerOrdersAPI } from "./farmer-orders.api";
import type { FarmerOrdersREQ } from "./farmer-orders.req";

export function useFarmerOrdersQuery(params: Partial<BasePaginationRequest<FarmerOrdersREQ>> = {}) {
  const request = { ...params, page: params.page ?? 1, size: params.size ?? 20 };
  return useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, request],
    queryFn: ({ signal }) => getFarmerOrdersAPI(request, signal),
  });
}

export function useFarmerOrderQuery(id: string) {
  return useQuery<FarmerOrderDetail>({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, id],
    enabled: Boolean(id),
    refetchInterval: (query) => ["HARVESTED", "FULFILLING"].includes(query.state.data?.status ?? "") ? 3_000 : false,
    queryFn: ({ signal }) => getFarmerOrderAPI(id, signal),
  });
}

export function useConfirmFarmerOrderMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => confirmFarmerOrderAPI(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.ORDERS }),
  });
}

export function useActivateFarmerContractMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => activateFarmerContractAPI(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.FARMER.ORDERS }),
  });
}

export function useNewFarmerOrdersQuery(params: Partial<BasePaginationRequest<FarmerOrdersREQ>> = {}) {
  const request = { ...params, page: params.page ?? 1, size: params.size ?? 20 };
  return useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, { readyForConfirmation: true, ...request }],
    queryFn: ({ signal }) => getNewFarmerOrdersAPI(request, signal),
  });
}
