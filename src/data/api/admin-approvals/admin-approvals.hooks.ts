"use client";

import type { BasePaginationRequest } from "../types/base.type";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";
import { getAdminApprovalsAPI } from "./admin-approvals.api";
import type { AdminApprovalsREQ } from "./admin-approvals.req";

export function useAdminApprovalsQuery(params: Partial<BasePaginationRequest<AdminApprovalsREQ>> = {}) {
  const request = { ...params, page: params.page ?? 1, size: params.size ?? 20 };
  return useQuery({
    queryKey: [...QUERY_KEYS.ADMIN.APPROVALS, request],
    queryFn: async ({ signal }) => {
      const first = await getAdminApprovalsAPI({ ...request, size: 100 }, signal);
      const pages = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - request.page) }, (_, index) =>
        getAdminApprovalsAPI({ ...request, size: 100, page: request.page + index + 1 }, signal)));
      return { ...first, data: [first, ...pages].flatMap(({ data }) => data)
        .sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING")) };
    },
  });
}
