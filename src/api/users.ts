import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import { PublicUser } from '@/types/auth.types';

export async function fetchUsers(search?: string): Promise<PublicUser[]> {
  const params: Record<string, string> = {};
  if (search?.trim()) {
    params.search = search.trim();
  }

  const response = await apiClient.get<
    ApiSuccessResponse<{ users: PublicUser[] }>
  >('/users', { params });
  return response.data.data.users;
}
