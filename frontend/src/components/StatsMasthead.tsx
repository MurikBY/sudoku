import { ScreenHeader } from "@/components/ScreenHeader";
import type { UiTextKey } from "@/content/uiText/en";
import type { StatsMode } from "@/hooks/useStatsMode";
import { useUiText } from "@/hooks/useUiText";

const STATS_MODES: { value: StatsMode; labelKey: UiTextKey }[] = [
  { value: "solo", labelKey: "stats.tab" },
  { value: "pvp", labelKey: "stats.games" },
];

function StatsModeTabs({
  mode,
  onSelectMode,
}: {
  mode: StatsMode;
  onSelectMode: (mode: StatsMode) => void;
}) {
  const { t } = useUiText();
  return (
    <div className="gazette-stats-mode" role="tablist" aria-label={t("stats.modeAria")}>
      {STATS_MODES.map((option, index) => {
        const isActive = mode === option.value;
        return (
          <span key={option.value} className="gazette-stats-period-item">
            {index > 0 && (
              <span className="gazette-stats-mode-sep-dot" aria-hidden="true">
                ·
              </span>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              className={
                isActive
                  ? "gazette-stats-mode-tab gazette-stats-mode-tab-active"
                  : "gazette-stats-mode-tab"
              }
              onClick={() => onSelectMode(option.value)}
            >
              {t(option.labelKey)}
            </button>
          </span>
        );
      })}
    </div>
  );
}

function PvpMastheadTitle({ title }: { title: string }) {
  return (
    <div className="gazette-stats-pvp-masthead-title-block">
      <div className="gazette-header-rule" aria-hidden="true" />
      <h2 className="gazette-stats-pvp-masthead-title">{title}</h2>
    </div>
  );
}

type StatsMastheadProps = {
  mode: StatsMode;
  pvpMastheadTitle: string | null;
  onSelectMode: (mode: StatsMode) => void;
};

export function StatsMasthead({ mode, pvpMastheadTitle, onSelectMode }: StatsMastheadProps) {
  return (
    <ScreenHeader title={<StatsModeTabs mode={mode} onSelectMode={onSelectMode} />}>
      {mode === "pvp" && pvpMastheadTitle && <PvpMastheadTitle title={pvpMastheadTitle} />}
    </ScreenHeader>
  );
}
