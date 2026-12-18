import type { UiTextKey } from "@/content/uiText/en";

export type ApiErrorKind =
  | "network"
  | "timeout"
  | "unauthorized"
  | "not_found"
  | "conflict"
  | "validation"
  | "unavailable"
  | "rate_limited"
  | "server"
  | "unknown";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  readonly serverMessage: string | null;

  constructor(
    kind: ApiErrorKind,
    status: number | null,
    code: string | null = null,
    serverMessage: string | null = null,
  ) {
    super(kind);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.serverMessage = serverMessage;
  }
}

export function apiErrorFromStatus(
  status: number,
  code: string | null = null,
  serverMessage: string | null = null,
): ApiError {
  if (status === 401 || status === 403) {
    return new ApiError("unauthorized", status, code, serverMessage);
  }
  if (status === 404) {
    return new ApiError("not_found", status, code, serverMessage);
  }
  if (status === 409) {
    return new ApiError("conflict", status, code, serverMessage);
  }
  if (status === 400 || status === 422) {
    return new ApiError("validation", status, code, serverMessage);
  }
  if (status === 503) {
    return new ApiError("unavailable", status, code, serverMessage);
  }
  if (status === 429) {
    return new ApiError("rate_limited", status, code, serverMessage);
  }
  if (status >= 500) {
    return new ApiError("server", status, code, serverMessage);
  }
  return new ApiError("unknown", status, code, serverMessage);
}

export function isPlayLockedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "play_locked";
}

function messageKeyForApiError(kind: ApiErrorKind, status: number | null): UiTextKey {
  switch (kind) {
    case "network":
      return "err.offlineRetry";
    case "timeout":
      return "err.timeout";
    case "unauthorized":
      return status === 403 ? "err.forbidden" : "err.session";
    case "not_found":
      return "err.gone";
    case "conflict":
      return "err.conflict";
    case "validation":
      return "err.rejected";
    case "unavailable":
      return "err.pool";
    case "rate_limited":
      return "err.rate";
    case "server":
      return "err.server";
    case "unknown":
      return "err.generic";
  }
}

// The server's own message is English, so the screen names the error by its kind.
export function apiErrorMessageKey(error: unknown): UiTextKey {
  if (error instanceof ApiError) {
    return messageKeyForApiError(error.kind, error.status);
  }
  if (error instanceof TypeError) {
    return messageKeyForApiError("network", null);
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return messageKeyForApiError("timeout", null);
  }
  return messageKeyForApiError("unknown", null);
}

// A request sent once per tap, such as the start of a game, is not repeated by itself, so a lost
// connection does not promise a retry. Every other failure is named as by apiErrorMessageKey.
export function oneShotErrorMessageKey(error: unknown): UiTextKey {
  const lostConnection =
    (error instanceof ApiError && error.kind === "network") || error instanceof TypeError;
  if (lostConnection) {
    return "err.offline";
  }
  return apiErrorMessageKey(error);
}

export function isRetryableApiError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.kind === "network" || error.kind === "timeout" || error.kind === "server";
  }
  return (
    error instanceof TypeError || (error instanceof DOMException && error.name === "AbortError")
  );
}
