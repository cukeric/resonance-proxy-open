/**
 * Standardized API response types.
 * All API endpoints return one of these shapes.
 */

/** Pagination metadata */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalPages: number;
  total: number;
}

/** Successful API response with data */
export interface ApiSuccessResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

/** Paginated API response — always includes meta */
export interface ApiPaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/** Error detail for API error responses */
export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

/** API error response */
export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

/** Union of possible API responses */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Type guard: checks if an API response is an error
 */
export function isApiError(response: ApiResponse<unknown>): response is ApiErrorResponse {
  return 'error' in response;
}

/**
 * Standard error codes used across all API endpoints.
 */
export const API_ERROR_CODES = {
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];
