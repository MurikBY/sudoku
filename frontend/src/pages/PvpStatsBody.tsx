import { useEffect, useState } from "react";

import { fetchGameReview, fetchGameReviewByCode } from "@/api/games";
import type { GameHistoryItem, GameReview, PartyResults } from "@/api/types";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GamesHistory } from "@/components/GamesHistory";
import { PartyResultsDetail } from "@/components/PartyResultsDetail";
import { usePartyMastheadTitle } from "@/hooks/usePartyMastheadTitle";
import { usePartyResults } from "@/hooks/usePartyResults";
import { usePvpHistory } from "@/hooks/usePvpHistory";
import { useReviewOpener } from "@/hooks/useReviewOpener";
import { useUiText } from "@/hooks/useUiText";
import type { UiTextKey } from "@/content/uiText/en";

type PvpStatsBodyProps = {
  initialPartyId: string | null;
  onMastheadTitleChange: (title: string | null) => void;
  onPartyOpenChange: (open: boolean) => void;
  onOpenReview: (review: GameReview) => void;
};

type PartyView = { kind: "loading" } | { kind: "results"; results: PartyResults } | null;

// The party view on screen, if any. A failed load leaves a selected party with no view.
function partyView(
  selectedPartyId: string | null,
  loading: boolean,
  results: PartyResults | null,
): PartyView {
  if (selectedPartyId === null) {
    return null;
  }
  if (results === null) {
    return loading ? { kind: "loading" } : null;
  }
  return results.id === selectedPartyId ? { kind: "results", results } : null;
}

export function PvpStatsBody({
  initialPartyId,
  onMastheadTitleChange,
  onPartyOpenChange,
  onOpenReview,
}: PvpStatsBodyProps) {
  const { t } = useUiText();
  const [loading, setLoading] = useState(initialPartyId !== null);
  const [error, setError] = useState<UiTextKey | null>(null);
  const [reconnecting, setReconnecting] = useState(false);
  const { selectedPartyId, results, loadResults } = usePartyResults({
    initialPartyId,
    setLoading,
    setError,
    setReconnecting,
  });
  const history = usePvpHistory({ enabled: selectedPartyId === null, onOpenReview });
  const bannerError = error ?? (selectedPartyId === null ? history.error : null);
  const bannerReconnecting =
    error !== null ? reconnecting : selectedPartyId === null && history.reconnecting;

  usePartyMastheadTitle({ selectedPartyId, results, onMastheadTitleChange });
  const view = partyView(selectedPartyId, loading, results);
  const partyOnScreen = view !== null;
  useEffect(() => {
    onPartyOpenChange(partyOnScreen);
    return () => onPartyOpenChange(false);
  }, [onPartyOpenChange, partyOnScreen]);
  const { reviewBusy, openReview } = useReviewOpener({ onOpenReview, setError });

  const handleHistoryItemClick = (item: GameHistoryItem) => {
    if (item.is_party && item.party_id) {
      void loadResults(item.party_id);
      return;
    }
    void openReview(() => fetchGameReview(item.id));
  };

  const banner = bannerError && (
    <div className="px-4 pt-2">
      <ErrorBanner message={bannerError} reconnecting={bannerReconnecting} />
    </div>
  );

  if (view?.kind === "loading") {
    return (
      <>
        {banner}
        <div className="gazette-stats-ledger">
          <p className="py-10 text-center font-display text-lg italic text-muted-foreground">
            {t("games.partyLoading")}
          </p>
        </div>
      </>
    );
  }

  if (view?.kind === "results") {
    return (
      <>
        {banner}
        <PartyResultsDetail
          results={view.results}
          loading={loading}
          reviewBusy={reviewBusy}
          onReviewPlayer={(shareCode) => {
            void openReview(() => fetchGameReviewByCode(shareCode));
          }}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <PvpGamesHistory
        history={history}
        loading={history.loading || loading}
        reviewBusy={reviewBusy}
        onHistoryItemClick={handleHistoryItemClick}
      />
    </>
  );
}

type PvpGamesHistoryProps = {
  history: ReturnType<typeof usePvpHistory>;
  loading: boolean;
  reviewBusy: boolean;
  onHistoryItemClick: (item: GameHistoryItem) => void;
};

function PvpGamesHistory({
  history,
  loading,
  reviewBusy,
  onHistoryItemClick,
}: PvpGamesHistoryProps) {
  return (
    <GamesHistory
      history={history.history}
      historyTotal={history.historyTotal}
      historyPage={history.historyPage}
      difficultyFilter={history.difficultyFilter}
      statusFilter={history.statusFilter}
      loading={loading}
      reviewBusy={reviewBusy}
      findCode={history.findCode}
      findBusy={history.findBusy}
      findError={history.findError}
      onDifficultyChange={history.changeDifficultyFilter}
      onStatusChange={history.changeStatusFilter}
      onPageChange={history.setHistoryPage}
      onHistoryItemClick={onHistoryItemClick}
      onFindCodeChange={history.setFindCode}
      onFindSubmit={() => void history.handleFindGame()}
    />
  );
}
