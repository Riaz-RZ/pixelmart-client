/** Response envelope shared by every contract endpoint (API_CONTRACT §4). */
export type ApiEnvelope<T> = {
  success: true;
  message: string;
  data: T;
};

/** Error body returned on non-2xx responses. */
export type ApiErrorBody = {
  success: false;
  message: string;
  code?: ErrorCode;
  data?: unknown;
};

/** Known error codes from the contract (§4.3); unknown codes still pass through. */
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "ACCOUNT_BLOCKED"
  | "SERVICE_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "AI_UPSTREAM_ERROR"
  | "INTERNAL_ERROR"
  // allow future contract codes without breaking the client
  | (string & {});

/** `data.pagination` shape on list endpoints. */
export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
