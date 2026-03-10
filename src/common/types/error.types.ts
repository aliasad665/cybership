export type ErrorCode =
  | "VALIDATION_ERROR"
  | "CONFIG_ERROR"
  | "AUTH_ERROR"
  | "HTTP_ERROR"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "MALFORMED_RESPONSE"
  | "TIMEOUT"
  | "UNKNOWN_ERROR";

export interface ErrorMeta {
  carrier?: string;
  operation?: string;
  statusCode?: number;
  details?: unknown;
}