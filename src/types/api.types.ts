export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  path?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | Record<string, unknown>;
  };
}

export interface HealthCheckData {
  status: "ok";
  uptime: number;
  environment: string;
  database: {
    status: "disconnected" | "connected" | "connecting" | "disconnecting";
  };
  timestamp: string;
}
