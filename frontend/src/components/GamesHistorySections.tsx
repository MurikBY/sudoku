import type { GameHistoryItem } from "@/api/types";
import { GamesPageControls } from "@/components/GamesPageControls";
import {
  GAMES_PAGE_SIZE,
  type GamesDifficultyFilter,
  type GamesStatusFilter,
} from "@/hooks/usePvpHistory";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import { formatGameStartedAt } from "@/lib/i18n/calendar";
import type { UiTextKey } from "@/content/uiText/en";
import { useUiText } from "@/hooks/useUiText";
import { DIFFICULTY_LABEL_KEY, GAME_STATUS_LABEL_KEY } from "@/lib/format/gameLabelKeys";

type FilterOption<Value extends string> = { value: Value; label: string };

const GAMES_DIFFICULTY_FILTERS: FilterOption<GamesDifficultyFilter>[] = [
  { value: "all", label: "All" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const GAMES_STATUS_FILTERS: FilterOption<GamesStatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "abandoned", label: "Abandoned" },
];

type FilterSelectProps<Value extends string> = {
  id: string;
  label: string;
  filterName: string;
  value: Value;
  options: FilterOption<Value>[];
  onChange: (value: Value) => void;
};

function FilterSelect<Value extends string>({
  id,
  label,
  filterName,
  value,
  options,
  onChange,
}: FilterSelectProps<Value>) {
  const parse = (raw: string): Value => {
    const match = options.find((option) => option.value === raw);
    if (!match) {
      throw new Error(`unknown games ${filterName} filter: ${raw}`);
    }
    return match.value;
  };
  return (
    <label className="gazette-stats-games-filter" htmlFor={id}>
      <span className="gazette-stats-games-filter-label">{label}</span>
      <select
        id={id}
        className="gazette-stats-games-filter-select"
        value={value}
        onChange={(event) => {
          onChange(parse(event.target.value));
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type GamesFiltersProps = {
  difficultyFilter: GamesDifficultyFilter;
  statusFilter: GamesStatusFilter;
  onDifficultyChange: (value: GamesDifficultyFilter) => void;
  onStatusChange: (value: GamesStatusFilter) => void;
};

export function GamesFilters({
  difficultyFilter,
  statusFilter,
  onDifficultyChange,
  onStatusChange,
}: GamesFiltersProps) {
  return (
    <div className="gazette-stats-games-filters">
      <FilterSelect
        id="games-filter-difficulty"
        label="Difficulty"
        filterName="difficulty"
        value={difficultyFilter}
        options={GAMES_DIFFICULTY_FILTERS}
        onChange={onDifficultyChange}
      />
      <FilterSelect
        id="games-filter-status"
        label="Status"
        filterName="status"
        value={statusFilter}
        options={GAMES_STATUS_FILTERS}
        onChange={onStatusChange}
      />
    </div>
  );
}

function HistoryStatusMark({ status }: { status: GameHistoryItem["status"] }) {
  const { t } = useUiText();
  const label = t(GAME_STATUS_LABEL_KEY[status]);
  return (
    <span className="gazette-stats-games-status" aria-label={label} title={label}>
      {status === "completed" ? (
        <HistoryStatusCheck />
      ) : status === "abandoned" ? (
        <HistoryStatusCross />
      ) : (
        <HistoryStatusCurrent />
      )}
    </span>
  );
}

function HistoryStatusCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M5 12.5 10 17.5 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HistoryStatusCross() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M6 6 18 18" strokeLinecap="round" />
      <path d="M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function HistoryStatusCurrent() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="12" cy="12" r="4.2" />
    </svg>
  );
}

function LineDot() {
  return (
    <span className="gazette-stats-games-dot" aria-hidden="true">
      ·
    </span>
  );
}

type HistoryItemButtonProps = {
  item: GameHistoryItem;
  reviewBusy: boolean;
  onClick: (item: GameHistoryItem) => void;
};

function HistoryItemButton({ item, reviewBusy, onClick }: HistoryItemButtonProps) {
  const { language, t } = useUiText();
  const isClickable = !item.is_party || Boolean(item.party_id);
  return (
    <button
      type="button"
      className="gazette-stats-games-item"
      disabled={!isClickable || reviewBusy}
      onClick={() => onClick(item)}
    >
      <span className="gazette-stats-games-line">
        {item.is_party && (
          <>
            Party
            <LineDot />
          </>
        )}
        {formatGameStartedAt(item.started_at, language)}
        <LineDot />
        {t(DIFFICULTY_LABEL_KEY[item.difficulty])}
        <LineDot />
        {formatElapsedSeconds(item.elapsed_seconds)}
        <LineDot />
        <HistoryStatusMark status={item.status} />
      </span>
    </button>
  );
}

type FindGameFormProps = {
  findCode: string;
  findBusy: boolean;
  findError: UiTextKey | null;
  onFindCodeChange: (value: string) => void;
  onFindSubmit: () => void;
};

export function FindGameForm({
  findCode,
  findBusy,
  findError,
  onFindCodeChange,
  onFindSubmit,
}: FindGameFormProps) {
  const { t } = useUiText();
  return (
    <footer className="gazette-stats-find-game-footer">
      <div className="gazette-stats-find-game-footer-rule" aria-hidden="true" />
      <form
        className="gazette-stats-find-game"
        onSubmit={(event) => {
          event.preventDefault();
          onFindSubmit();
        }}
      >
        <div className="gazette-stats-find-game-row">
          <label className="gazette-stats-find-game-label" htmlFor="find-game-code">
            Find game
          </label>
          <input
            id="find-game-code"
            type="text"
            className="gazette-stats-find-game-input"
            value={findCode}
            placeholder="CODE"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onFindCodeChange(event.target.value.toUpperCase())}
          />
          <button
            type="submit"
            className="gazette-stats-find-game-submit"
            disabled={findBusy || !findCode.trim()}
          >
            {findBusy ? "…" : "Go"}
          </button>
        </div>
        {findError && <p className="gazette-stats-find-game-error">{t(findError)}</p>}
      </form>
    </footer>
  );
}

type GamesLedgerProps = {
  history: GameHistoryItem[] | null;
  historyTotal: number;
  historyPage: number;
  filtersActive: boolean;
  loading: boolean;
  reviewBusy: boolean;
  onPageChange: (nextPage: number) => void;
  onHistoryItemClick: (item: GameHistoryItem) => void;
};

export function GamesLedger({
  history,
  historyTotal,
  historyPage,
  filtersActive,
  loading,
  reviewBusy,
  onPageChange,
  onHistoryItemClick,
}: GamesLedgerProps) {
  const showInitialLoading = loading && history === null;
  const historyPageCount = Math.max(1, Math.ceil(historyTotal / GAMES_PAGE_SIZE));
  return (
    <div className="gazette-stats-ledger gazette-stats-games-ledger">
      {showInitialLoading && (
        <p className="py-10 text-center font-display text-lg italic text-muted-foreground">
          Loading games…
        </p>
      )}
      {!showInitialLoading && history && history.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {filtersActive
            ? "No games match these filters."
            : "No games yet. Start one from the home screen."}
        </p>
      )}
      {history && history.length > 0 && (
        <div
          className={
            loading
              ? "gazette-stats-ledger-body gazette-stats-ledger-refreshing"
              : "gazette-stats-ledger-body"
          }
        >
          <section className="gazette-stats-ledger-block gazette-stats-games-block">
            <ul className="gazette-stats-games-list">
              {history.map((item) => (
                <li key={item.id}>
                  <HistoryItemButton
                    item={item}
                    reviewBusy={reviewBusy}
                    onClick={onHistoryItemClick}
                  />
                </li>
              ))}
            </ul>
          </section>
          <GamesPageControls
            page={historyPage}
            pageCount={historyTotal === 0 ? 0 : historyPageCount}
            disabled={loading || reviewBusy}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
}
