"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";
import type { FarmerHarvestsRES } from "./farmer-harvests.res";
import { getFarmerHarvestsAPI } from "./farmer-harvests.api";

export function useFarmerHarvestsQuery() {
  return useQuery<FarmerHarvestsRES>({
    queryKey: [...QUERY_KEYS.FARMER.HARVESTS],
    refetchInterval: (query) => query.state.data?.harvests.some((harvest) => harvest.handedOverAt && harvest.orderStatus !== "COMPLETED") ? 3_000 : false,
    queryFn: ({ signal }) => getFarmerHarvestsAPI(signal),
  });
}
