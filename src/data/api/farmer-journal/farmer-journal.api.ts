import { type BasePaginationRequest, type BasePaginationResponse } from '../types/base.type';
import { ENDPOINTS } from '@/lib/constants/endpoints.constant';
import { apiClient, portalHeaders } from '../apiClient';
import { type FarmerJournalREQ } from './farmer-journal.req';
import { type FarmerJournalRES } from './farmer-journal.res';

export const getFarmerJournalAPI = (params: BasePaginationRequest<FarmerJournalREQ>, signal?: AbortSignal): Promise<BasePaginationResponse<FarmerJournalRES>> =>
  apiClient.get(ENDPOINTS.FARMER.JOURNAL, {
    headers: portalHeaders('farmer'),
    params: params,
    signal,
  });

export function createFarmerJournalAPI(entry: {
  plotId: string;
  orderId?: string;
  activityType: string;
  description: string;
  occurredAt: string;
  mediaUrls: string[];
  syncId: string;
  growthStage?: string;
  fruitCountImageUrl?: string;
  fruitSampleTreeId?: string;
  fruitObservations?: { treeId: string; count: number }[];
  representativeSample?: boolean;
}) {
  return apiClient.post<FarmerJournalRES[number]>(ENDPOINTS.FARMER.JOURNAL, entry, {
    headers: portalHeaders("farmer"),
  });
}

export function getJournalDetail(id: string, signal?: AbortSignal) {
  return apiClient.get<FarmerJournalRES[number]>(
    `${ENDPOINTS.FARMER.JOURNAL}/${encodeURIComponent(id)}`, { signal },
  );
}

export function updateJournalAnalysis(id: string, action: "confirm" | "retry", body: Record<string, unknown>) {
  return apiClient.post<FarmerJournalRES[number]>(
    `${ENDPOINTS.FARMER.AI}/${encodeURIComponent(id)}/${action}`, body,
  );
}

export async function uploadJournalMedia(file: File): Promise<string> {
  const response = await fetch("/api/journal-media", {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.url !== "string")
    throw new Error(data?.message ?? "Chưa tải được tệp.");
  return data.url;
}

export function editJournal(id: string, description: string) {
  return apiClient.patch<FarmerJournalRES[number]>(
    `${ENDPOINTS.FARMER.JOURNAL}/${encodeURIComponent(id)}`, { description },
  );
}
