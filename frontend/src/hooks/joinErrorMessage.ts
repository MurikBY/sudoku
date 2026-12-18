import type { UiTextKey } from "@/content/uiText/en";
import { ApiError, apiErrorMessageKey, isPlayLockedError } from "@/lib/api/apiError";

// null: a play-lock conflict already left the lobby screen, so there is nothing to say.
export function joinErrorMessage(error: unknown): UiTextKey | null {
  if (isPlayLockedError(error)) {
    return null;
  }
  if (error instanceof ApiError && error.kind === "conflict" && error.serverMessage !== null) {
    if (error.serverMessage.startsWith("party is full")) {
      return "join.full";
    }
    if (error.serverMessage.startsWith("party has already started")) {
      return "join.started";
    }
    if (error.serverMessage.startsWith("party was cancelled")) {
      return "join.cancelled";
    }
  }
  if (error instanceof ApiError && (error.kind === "not_found" || error.kind === "conflict")) {
    return "join.invalid";
  }
  return apiErrorMessageKey(error);
}
