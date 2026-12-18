import { describe, expect, it } from "vitest";

import type { UiTextKey } from "@/content/uiText/en";
import {
  ApiError,
  apiErrorFromStatus,
  apiErrorMessageKey,
  isRetryableApiError,
  oneShotErrorMessageKey,
  type ApiErrorKind,
} from "@/lib/api/apiError";

const kindMessageKeys: Record<ApiErrorKind, UiTextKey> = {
  network: "err.offlineRetry",
  timeout: "err.timeout",
  unauthorized: "err.session",
  not_found: "err.gone",
  conflict: "err.conflict",
  validation: "err.rejected",
  unavailable: "err.pool",
  rate_limited: "err.rate",
  server: "err.server",
  unknown: "err.generic",
};

describe("apiErrorMessageKey", () => {
  it.each(Object.entries(kindMessageKeys) as [ApiErrorKind, UiTextKey][])(
    "names %s by its dictionary key",
    (kind, key) => {
      expect(apiErrorMessageKey(new ApiError(kind, null))).toBe(key);
    },
  );

  it("tells a forbidden action apart from an expired session", () => {
    expect(apiErrorMessageKey(new ApiError("unauthorized", 403, "party_forbidden"))).toBe(
      "err.forbidden",
    );
    expect(apiErrorMessageKey(new ApiError("unauthorized", 401, "unauthorized"))).toBe(
      "err.session",
    );
  });

  it("reads 429 as rate_limited and drops the English server message", () => {
    const error = apiErrorFromStatus(
      429,
      "pool_take_rate_limited",
      "Too many new games in a minute. Try again shortly.",
    );
    expect(error.kind).toBe("rate_limited");
    expect(apiErrorMessageKey(error)).toBe("err.rate");
    expect(isRetryableApiError(error)).toBe(false);
  });

  it("drops the English server message when no puzzle is ready", () => {
    const error = apiErrorFromStatus(
      503,
      "puzzle_pool_empty",
      "No puzzles ready for this difficulty. Try again in a couple of minutes.",
    );
    expect(apiErrorMessageKey(error)).toBe("err.pool");
  });

  it("keeps the fixed conflict sentence when the server sent its own", () => {
    expect(
      apiErrorMessageKey(new ApiError("conflict", 409, "party_full", "party is full: x")),
    ).toBe("err.conflict");
  });

  it("drops the status code from server and unknown errors", () => {
    expect(apiErrorMessageKey(new ApiError("server", 502))).toBe("err.server");
    expect(apiErrorMessageKey(new ApiError("unknown", 418))).toBe("err.generic");
  });

  it("reads a TypeError as no connection", () => {
    expect(apiErrorMessageKey(new TypeError("Failed to fetch"))).toBe("err.offlineRetry");
  });

  it("reads an abort as a timeout", () => {
    expect(apiErrorMessageKey(new DOMException("Aborted", "AbortError"))).toBe("err.timeout");
  });

  it("reads any other failure as unknown", () => {
    expect(apiErrorMessageKey(new Error("boom"))).toBe("err.generic");
    expect(apiErrorMessageKey("boom")).toBe("err.generic");
  });
});

describe("oneShotErrorMessageKey", () => {
  it("says no connection without a retry for a lost connection", () => {
    expect(oneShotErrorMessageKey(new ApiError("network", null))).toBe("err.offline");
    expect(oneShotErrorMessageKey(new TypeError("Failed to fetch"))).toBe("err.offline");
  });

  it("names every other failure as apiErrorMessageKey does", () => {
    expect(oneShotErrorMessageKey(new ApiError("server", 500))).toBe("err.server");
    expect(oneShotErrorMessageKey(new ApiError("timeout", null))).toBe("err.timeout");
    expect(oneShotErrorMessageKey(apiErrorFromStatus(503, "pool_empty"))).toBe("err.pool");
  });
});
