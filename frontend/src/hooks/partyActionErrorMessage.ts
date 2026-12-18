import type { UiTextKey } from "@/content/uiText/en";
import { apiErrorMessageKey, isPlayLockedError } from "@/lib/api/apiError";

// null: a play-lock conflict already leaves the lobby screen, so it gets no message here.
export function partyActionErrorMessage(error: unknown): UiTextKey | null {
  if (isPlayLockedError(error)) {
    return null;
  }
  return apiErrorMessageKey(error);
}
