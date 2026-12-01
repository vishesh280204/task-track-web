import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import {
  DashboardQueryParams,
  DashboardStatsDTO,
} from '@/types/dashboard.types';

export function buildDashboardQueryParams(
  params: DashboardQueryParams = {}
): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.project) {
    query.project = params.project;
  }
  if (params.includeArchived !== undefined) {
    query.includeArchived = params.includeArchived ? 'true' : 'false';
  }
  return query;
}

export async function fetchDashboardStats(
  params: DashboardQueryParams = {}
): Promise<DashboardStatsDTO> {
  const response = await apiClient.get<
    ApiSuccessResponse<DashboardStatsDTO>
  >('/dashboard', {
    params: buildDashboardQueryParams(params),
  });
  return response.data.data;
}
