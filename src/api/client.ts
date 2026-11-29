import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  HealthCheckData,
} from '@/types/api.types';

let getAccessTokenFn: (() => string | null) | null = null;

/**
 * Registers an external token provider (wired in Module 02 AuthContext)
 * so Axios attaches Bearer tokens without introducing circular imports.
 */
export function registerAccessTokenProvider(getter: () => string | null): void {
  getAccessTokenFn = getter;
}

export const apiClient = axios.create({
  baseURL: env.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessTokenFn?.();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extracts a human-readable message from structured backend ApiErrorResponse payloads
 * or generic network/Axios errors.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    const serverMessage = axiosErr.response?.data?.error?.message;
    if (serverMessage) {
      return serverMessage;
    }
    if (axiosErr.message) {
      return axiosErr.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export async function fetchApiHealth(): Promise<HealthCheckData> {
  const response = await apiClient.get<ApiSuccessResponse<HealthCheckData>>('/health');
  return response.data.data;
}
