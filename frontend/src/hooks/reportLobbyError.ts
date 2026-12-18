import type { Dispatch } from "react";

import type { UiTextKey } from "@/content/uiText/en";
import type { PartyLobbyAction } from "@/hooks/partyLobbyState";

// null is an error that already moved the user elsewhere, such as a play-lock conflict.
export function reportLobbyError(dispatch: Dispatch<PartyLobbyAction>, message: UiTextKey | null) {
  if (message !== null) {
    dispatch({ type: "setError", error: message });
  }
}
