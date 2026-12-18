import { useEffect } from "react";

import type { PartyResults } from "@/api/types";
import { useUiText } from "@/hooks/useUiText";
import { formatPartyLobbyName } from "@/lib/format/formatPartyLobbyName";

type UsePartyMastheadTitleArgs = {
  selectedPartyId: string | null;
  results: PartyResults | null;
  onMastheadTitleChange: (title: string | null) => void;
};

// The masthead names the party once its results are on screen, and clears when they leave.
export function usePartyMastheadTitle({
  selectedPartyId,
  results,
  onMastheadTitleChange,
}: UsePartyMastheadTitleArgs) {
  const { language } = useUiText();
  useEffect(() => {
    if (selectedPartyId && results && results.id === selectedPartyId) {
      onMastheadTitleChange(formatPartyLobbyName(results.code, results.started_at, language));
      return () => onMastheadTitleChange(null);
    }
    onMastheadTitleChange(null);
    return () => onMastheadTitleChange(null);
  }, [language, onMastheadTitleChange, results, selectedPartyId]);
}
