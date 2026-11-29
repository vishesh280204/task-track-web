import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import {
  AuthResult,
  LoginInput,
  PublicUser,
  RegisterInput,
} from '@/types/auth.types';

export async function loginRequest(input: LoginInput): Promise<AuthResult> {
  const response = await apiClient.post<ApiSuccessResponse<AuthResult>>(
    '/auth/login',
    input
  );
  return response.data.data;
}

export async function registerRequest(input: RegisterInput): Promise<AuthResult> {
  const response = await apiClient.post<ApiSuccessResponse<AuthResult>>(
    '/auth/register',
    input
  );
  return response.data.data;
}

export async function refreshTokensRequest(
  refreshToken: string
): Promise<AuthResult> {
  const response = await apiClient.post<ApiSuccessResponse<AuthResult>>(
    '/auth/refresh',
    { refreshToken }
  );
  return response.data.data;
}

export async function fetchCurrentUser(): Promise<PublicUser> {
  const response = await apiClient.get<ApiSuccessResponse<{ user: PublicUser }>>(
    '/auth/me'
  );
  return response.data.data.user;
}
