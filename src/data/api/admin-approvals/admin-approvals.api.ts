import { type BasePaginationRequest, type BasePaginationResponse } from '../types/base.type';
import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type AdminApprovalsREQ } from './admin-approvals.req';
import { type AdminApprovalsRES } from './admin-approvals.res';

export const getAdminApprovalsAPI = (params: BasePaginationRequest<AdminApprovalsREQ>, signal?: AbortSignal): Promise<BasePaginationResponse<AdminApprovalsRES>> =>
  apiClient.get(ENDPOINTS.ADMIN.APPROVALS, {
    headers: portalHeaders('admin'),
    params: params,
    signal,
  });

const approvalUrl = (id: string) => ENDPOINTS.ADMIN.APPROVALS + "/" + encodeURIComponent(id);
const adminOptions = { headers: portalHeaders("admin") };

export const getAdminApprovalAPI = (id: string) => apiClient.get<import("../types/base.type").ApiEntity>(approvalUrl(id), adminOptions);
export const decideAdminApprovalAPI = (id: string, decision: "APPROVED" | "REJECTED", note: string) =>
  apiClient.patch(approvalUrl(id) + "/decision", { decision, note }, adminOptions);
