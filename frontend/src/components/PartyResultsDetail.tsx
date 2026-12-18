import type { PartyResults } from "@/api/types";
import { AssistsDetailGroups } from "@/components/AssistsDetailGroups";
import { assistsFromPayload } from "@/lib/play/preferencesSync";
import { partyPlayerStatLabel, partyPlayerTimeLabel } from "@/lib/play/partyResultsDisplay";
import { useUiText } from "@/hooks/useUiText";
import { formatDisplayName } from "@/lib/format/displayName";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";

type PartyResultsDetailProps = {
  results: PartyResults;
  loading: boolean;
  reviewBusy: boolean;
  onReviewPlayer: (shareCode: string) => void;
};

export function PartyResultsDetail({
  results,
  loading,
  reviewBusy,
  onReviewPlayer,
}: PartyResultsDetailProps) {
  const { language, t } = useUiText();
  return (
    <div className="gazette-stats-ledger gazette-stats-party-detail">
      <div
        className={
          loading
            ? "gazette-stats-party-detail-body gazette-stats-ledger-refreshing"
            : "gazette-stats-party-detail-body"
        }
      >
        <p className="gazette-stats-pvp-difficulty">
          {t("common.diffLine", { level: t(DIFFICULTY_LABEL_KEY[results.difficulty]) })}
        </p>
        <div className="gazette-stats-pvp-assists">
          <AssistsDetailGroups assists={assistsFromPayload(results.assists)} />
        </div>
        <div
          className="gazette-stats-ledger-rule gazette-stats-pvp-table-rule"
          aria-hidden="true"
        />
        <table className="stats-difficulty-table gazette-stats-pvp-table">
          <PartyResultsHead />
          <tbody>
            {results.players.map((player) => {
              const canReview = Boolean(player.share_code);
              return (
                <tr key={player.user_id}>
                  <th scope="row" className="gazette-stats-pvp-player-col">
                    {canReview ? (
                      <button
                        type="button"
                        className="gazette-stats-pvp-player-link"
                        disabled={reviewBusy}
                        onClick={() => {
                          if (!player.share_code) {
                            throw new Error("party player missing share_code");
                          }
                          onReviewPlayer(player.share_code);
                        }}
                      >
                        {formatDisplayName(player.display_name, language)}
                      </button>
                    ) : (
                      formatDisplayName(player.display_name, language)
                    )}
                  </th>
                  <td>{partyPlayerTimeLabel(player, language)}</td>
                  <td>{partyPlayerStatLabel(player, "mistakes_count")}</td>
                  <td>{partyPlayerStatLabel(player, "hints_count")}</td>
                  <td>{partyPlayerStatLabel(player, "pencil_count")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="gazette-stats-pvp-review-hint">{t("party.hint")}</p>
        <div className="gazette-stats-ledger-rule" aria-hidden="true" />
      </div>
    </div>
  );
}

// The short heading fits the column; a screen reader hears the whole word.
function PartyResultsHead() {
  const { t } = useUiText();
  return (
    <thead>
      <tr>
        <th scope="col" className="gazette-stats-pvp-player-col">
          {t("common.player")}
        </th>
        <th scope="col">{t("metric.time")}</th>
        <th scope="col" aria-label={t("metric.mistakes")}>
          {t("table.mistakes")}
        </th>
        <th scope="col" aria-label={t("metric.hints")}>
          {t("table.hints")}
        </th>
        <th scope="col" aria-label={t("metric.pencil")}>
          {t("table.pencil")}
        </th>
      </tr>
    </thead>
  );
}
