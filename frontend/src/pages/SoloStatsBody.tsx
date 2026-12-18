import type { StatsPeriod, UserStats } from "@/api/types";
import { ErrorBanner } from "@/components/ErrorBanner";
import {
  DifficultyTable,
  ResetStatsControl,
  SoloOverview,
  StatsPeriodTabs,
} from "@/components/SoloStatsSections";
import { usePlayDataReset } from "@/hooks/usePlayDataReset";
import { useUiText } from "@/hooks/useUiText";
import type { UiTextKey } from "@/content/uiText/en";

type SoloStatsBodyProps = {
  stats: UserStats | null;
  period: StatsPeriod;
  loading: boolean;
  error: UiTextKey | null;
  reconnecting?: boolean;
  onPeriodChange: (period: StatsPeriod) => void;
  onPlayDataReset: () => void;
};

export function SoloStatsBody({
  stats,
  period,
  loading,
  error,
  reconnecting,
  onPeriodChange,
  onPlayDataReset,
}: SoloStatsBodyProps) {
  const { t } = useUiText();
  const showInitialLoading = loading && !stats;
  const reset = usePlayDataReset(onPlayDataReset);

  return (
    <>
      {error && (
        <div className="px-4 pt-2">
          <ErrorBanner message={error} reconnecting={reconnecting} />
        </div>
      )}

      <div className="gazette-stats-ledger gazette-stats-ledger-solo">
        <div
          className={
            loading && stats
              ? "gazette-stats-ledger-body gazette-stats-ledger-refreshing"
              : "gazette-stats-ledger-body"
          }
        >
          <StatsPeriodTabs period={period} onPeriodChange={onPeriodChange} />

          {showInitialLoading && (
            <p className="py-10 text-center font-display text-lg italic text-muted-foreground">
              {t("stats.loading")}
            </p>
          )}

          {!showInitialLoading && !stats && !error && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t("stats.unavailable")}
            </p>
          )}

          {stats && (
            <>
              <SoloOverview stats={stats} />
              <div className="gazette-stats-chrome gazette-stats-chrome-fact">
                <p className="gazette-stats-fact">{t("stats.fact")}</p>
              </div>
              <DifficultyTable stats={stats} />
              <ResetStatsControl
                resetBusy={reset.resetBusy}
                resetError={reset.resetError}
                onReset={() => void reset.requestReset()}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
