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
  orderId: string;
  orderTreeGroup?: boolean;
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

export function updateJournalAnalysis(id: string, action: "confirm" | "retry" | "run", body: Record<string, unknown>) {
  return apiClient.post<FarmerJournalRES[number]>(
    `${ENDPOINTS.FARMER.AI}/${encodeURIComponent(id)}/${action}`, body,
    { headers: portalHeaders("farmer"), ...(action === "run" ? { timeout: 65_000 } : {}) },
  );
}

export async function uploadJournalMedia(file: File): Promise<string> {
  if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_HOMEFARM_S3_UPLOAD === "true") {
    const signed = await apiClient.post<{ uploadUrl: string; url: string; fields: Record<string, string> }>(
      "farmer/media/upload", { contentType: file.type, size: file.size }, { headers: portalHeaders("farmer") },
    );
    const form = new FormData();
    for (const [key, value] of Object.entries(signed.fields)) form.append(key, value);
    form.append("file", file);
    let response: Response;
    try {
      response = await fetch(signed.uploadUrl, { method: "POST", body: form });
    } catch {
      throw new Error("Không kết nối được S3 từ trình duyệt. Kiểm tra mạng và CORS cho địa chỉ Farmer Portal.");
    }
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const code = /<Code>([A-Za-z0-9]+)<\/Code>/.exec(body)?.[1];
      const reason = {
        AccessDenied: "Kiểm tra quyền s3:PutObject trên public/media/* của khóa AWS mà API đang dùng.",
        InvalidAccessKeyId: "Khóa AWS mà API đang dùng không hợp lệ.",
        SignatureDoesNotMatch: "Kiểm tra Access Key ID, Secret Access Key và vùng của bucket.",
        ExpiredToken: "Phiên AWS đã hết hạn. Cập nhật khóa và token phiên.",
        InvalidToken: "Kiểm tra token phiên AWS của API.",
      }[code ?? ""];
      throw new Error(`S3 từ chối tải ảnh (HTTP ${response.status}${code ? `, ${code}` : ""}).${reason ? ` ${reason}` : ""}`);
    }
    return signed.url;
  }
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
