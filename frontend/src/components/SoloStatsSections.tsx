import type { ReactNode } from "react";

import type { Difficulty, DifficultyStats, StatsPeriod, UserStats } from "@/api/types";
import { formatOptionalElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import { formatOptionalAverage, winRatePercentValue } from "@/lib/format/statsDisplay";
import type { Language } from "@/lib/i18n/language";
import type { UiTextKey } from "@/content/uiText/en";
import { useUiText } from "@/hooks/useUiText";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

const STATS_PERIODS: { value: StatsPeriod; labelKey: UiTextKey }[] = [
  { value: "all", labelKey: "period.all" },
  { value: "month", labelKey: "period.month" },
  { value: "week", labelKey: "period.week" },
];

const DIFFICULTY_ROWS: {
  labelKey: UiTextKey;
  value: (stats: DifficultyStats, language: Language) => ReactNode;
}[] = [
  {
    labelKey: "stats.tStarted",
    value: (stats) => String(stats.games_started),
  },
  {
    labelKey: "stats.wins",
    value: (stats) => <WinRateValue winRate={stats.win_rate} count={stats.games_completed} />,
  },
  {
    labelKey: "stats.tClean",
    value: (stats) => <WinRateValue winRate={stats.clean_win_rate} count={stats.clean_wins} />,
  },
  {
    labelKey: "stats.tAvgClean",
    value: (stats) => formatOptionalElapsedSeconds(stats.avg_clean_seconds),
  },
  {
    labelKey: "stats.avgHints",
    value: (stats, language) => formatOptionalAverage(stats.avg_hints, language),
  },
  {
    labelKey: "stats.avgPencil",
    value: (stats, language) => formatOptionalAverage(stats.avg_pencil, language),
  },
];

function WinRateValue({ winRate, count }: { winRate: number | null; count: number }) {
  const percent = winRatePercentValue(winRate);
  if (percent === null) {
    return "–";
  }
  return (
    <>
      {count}
      <span className="gazette-stats-rate-count">
        {" "}
        ({percent}
        <span className="gazette-stats-percent">%</span>)
      </span>
    </>
  );
}

function StatRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="gazette-stats-overview-row">
      <span className="gazette-stats-overview-label">{label}</span>
      <span className="gazette-stats-overview-dots" aria-hidden="true" />
      <span className="gazette-stats-overview-value">{value}</span>
    </div>
  );
}

type StatsPeriodTabsProps = {
  period: StatsPeriod;
  onPeriodChange: (period: StatsPeriod) => void;
};

export function StatsPeriodTabs({ period, onPeriodChange }: StatsPeriodTabsProps) {
  const { t } = useUiText();
  return (
    <div
      className="gazette-stats-chrome gazette-stats-period"
      role="tablist"
      aria-label={t("period.aria")}
    >
      {STATS_PERIODS.map((option, index) => {
        const isActive = period === option.value;
        return (
          <span key={option.value} className="gazette-stats-period-item">
            {index > 0 && (
              <span className="gazette-stats-period-sep" aria-hidden="true">
                /
              </span>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              className={
                isActive
                  ? "gazette-stats-period-tab gazette-stats-period-tab-active"
                  : "gazette-stats-period-tab"
              }
              onClick={() => onPeriodChange(option.value)}
            >
              {t(option.labelKey)}
            </button>
          </span>
        );
      })}
    </div>
  );
}

export function SoloOverview({ stats }: { stats: UserStats }) {
  const { language, t } = useUiText();
  return (
    <section className="gazette-stats-ledger-block">
      <div className="gazette-stats-ledger-rule" aria-hidden="true" />
      <div className="flex flex-col">
        <StatRow label={t("stats.started")} value={String(stats.games_started)} />
        <StatRow
          label={t("stats.wins")}
          value={<WinRateValue winRate={stats.win_rate} count={stats.games_completed} />}
        />
        <StatRow
          label={t("stats.clean")}
          value={<WinRateValue winRate={stats.clean_win_rate} count={stats.clean_wins} />}
        />
        <StatRow
          label={t("stats.avgHints")}
          value={formatOptionalAverage(stats.avg_hints, language)}
        />
        <StatRow
          label={t("stats.avgPencil")}
          value={formatOptionalAverage(stats.avg_pencil, language)}
        />
      </div>
      <div className="gazette-stats-ledger-rule" aria-hidden="true" />
    </section>
  );
}

export function DifficultyTable({ stats }: { stats: UserStats }) {
  const { language, t } = useUiText();
  return (
    <section className="gazette-stats-ledger-block">
      <div className="gazette-stats-ledger-rule" aria-hidden="true" />
      <table className="stats-difficulty-table stats-level-table">
        <thead>
          <tr>
            <th scope="col" className="stats-difficulty-table-metric">
              {t("stats.metric")}
            </th>
            {DIFFICULTIES.map((difficulty) => (
              <th key={difficulty} scope="col">
                {t(DIFFICULTY_LABEL_KEY[difficulty])}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DIFFICULTY_ROWS.map((row) => (
            <tr key={row.labelKey}>
              <th scope="row" className="stats-difficulty-table-metric">
                {t(row.labelKey)}
              </th>
              {DIFFICULTIES.map((difficulty) => (
                <td key={difficulty}>{row.value(stats.by_difficulty[difficulty], language)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="gazette-stats-ledger-rule" aria-hidden="true" />
    </section>
  );
}

type ResetStatsControlProps = {
  resetBusy: boolean;
  resetError: UiTextKey | null;
  onReset: () => void;
};

export function ResetStatsControl({ resetBusy, resetError, onReset }: ResetStatsControlProps) {
  const { t } = useUiText();
  return (
    <div className="gazette-stats-chrome gazette-stats-chrome-reset gazette-stats-reset">
      <button
        type="button"
        className="gazette-stats-reset-btn"
        disabled={resetBusy}
        onClick={onReset}
      >
        {resetBusy ? t("stats.resetting") : t("stats.reset")}
      </button>
      {resetError && <p className="error gazette-stats-reset-error">{t(resetError)}</p>}
    </div>
  );
}
