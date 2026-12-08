export interface HealthResponse {
  status: 'ok';
  service: 'api';
}

export type ReadinessResponse =
  | { status: 'ready'; checks: { database: 'disabled' | 'up' } }
  | { status: 'not_ready'; checks: { database: 'down' } };

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}
