import type { ApiEntity } from "../types/base.type";
import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type AdminComplianceREQ } from './admin-compliance.req';
import { type AdminComplianceRES } from './admin-compliance.res';

export const getAdminComplianceAPI = (params: AdminComplianceREQ = {}, signal?: AbortSignal): Promise<AdminComplianceRES> =>
  apiClient.get(ENDPOINTS.ADMIN.COMPLIANCE, {
    headers: portalHeaders('admin'),
    params: params,
    signal,
  });

export const createInspectionAPI = (body: { harvestId: string; inspectorId: string }) =>
  apiClient.post<ApiEntity>(ENDPOINTS.ADMIN.COMPLIANCE + "/inspections", body, { headers: portalHeaders("admin") });

export const confirmInspectionAPI = ({ id, result, note }: { id: string; result: "PASSED" | "FAILED"; note: string }) =>
  apiClient.patch<ApiEntity>(ENDPOINTS.ADMIN.COMPLIANCE + "/inspections/" + encodeURIComponent(id) + "/confirm",
    { result, note }, { headers: portalHeaders("admin") });
