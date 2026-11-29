import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  HealthCheckData,
} from '@/types/api.types';

type AccessTokenGetter = (() => string | null) | null;
type TokenRefreshHandler = (() => Promise<string | null>) | null;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let getAccessTokenFn: AccessTokenGetter = null;
let refreshTokensFn: TokenRefreshHandler = null;
let inflightRefreshPromise: Promise<string | null> | null = null;

/**
 * Registers an external token provider (wired in AuthContext)
 * so Axios attaches Bearer tokens without introducing circular imports.
 */
export function registerAccessTokenProvider(getter: AccessTokenGetter): void {
  getAccessTokenFn = getter;
}

/**
 * Registers a single-flight refresh handler used when protected endpoints return 401.
 */
export function registerTokenRefreshHandler(handler: TokenRefreshHandler): void {
  refreshTokensFn = handler;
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

function isAuthEndpointWithoutRefresh(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh')
  );
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const url = originalConfig?.url ?? '';

    if (
      !originalConfig ||
      originalConfig._retry ||
      isAuthEndpointWithoutRefresh(url) ||
      !refreshTokensFn
    ) {
      return Promise.reject(error);
    }

    originalConfig._retry = true;

    if (!inflightRefreshPromise) {
      inflightRefreshPromise = refreshTokensFn().finally(() => {
        inflightRefreshPromise = null;
      });
    }

    const nextAccessToken = await inflightRefreshPromise;
    if (!nextAccessToken) {
      return Promise.reject(error);
    }

    originalConfig.headers.Authorization = `Bearer ${nextAccessToken}`;
    return apiClient(originalConfig);
  }
);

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
