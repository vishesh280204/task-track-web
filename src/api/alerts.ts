import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import {
  AlertCountResponse,
  AlertDTO,
  AlertListResponse,
} from '@/types/alert.types';

export async function fetchAlerts(): Promise<AlertListResponse> {
  const response = await apiClient.get<ApiSuccessResponse<AlertListResponse>>(
    '/alerts'
  );
  return response.data.data;
}

export async function fetchAlertsCount(): Promise<number> {
  const response = await apiClient.get<ApiSuccessResponse<AlertCountResponse>>(
    '/alerts/count'
  );
  return response.data.data.count;
}

export async function dismissAlert(alertId: string): Promise<AlertDTO> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ alert: AlertDTO }>
  >(`/alerts/${alertId}/dismiss`);
  return response.data.data.alert;
}
