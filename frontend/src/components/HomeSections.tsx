import { HomeIndexLink } from "@/components/HomeIndexLink";
import { useUiText } from "@/hooks/useUiText";
import { formatHomeDate } from "@/lib/i18n/calendar";

export function HomeMasthead() {
  const { language, t } = useUiText();
  return (
    <header className="gazette-home-masthead home-masthead-panel">
      <p className="gazette-home-kicker">{t("home.kicker")}</p>
      <h1 className="home-masthead home-masthead-title">The Daily Sudoku</h1>
      <p className="home-masthead-date font-mono tracking-[0.04em] text-muted-foreground">
        {formatHomeDate(new Date(), language)}
      </p>
      <div className="gazette-home-masthead-rule" />
    </header>
  );
}

export function PlayLockHint() {
  const { t } = useUiText();
  return (
    <p className="home-play-lock-hint" role="status">
      {t("home.lock")}
    </p>
  );
}

type HomeIndexProps = {
  learningLabel: string;
  playDisabled: boolean;
  onNewGame: () => void;
  onPlayWithFriends: () => void;
  onOpenLearn: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onOpenResults: () => void;
  onOpenRating: () => void;
};

export function HomeIndex({
  learningLabel,
  playDisabled,
  onNewGame,
  onPlayWithFriends,
  onOpenLearn,
  onOpenGuide,
  onOpenSettings,
  onOpenResults,
  onOpenRating,
}: HomeIndexProps) {
  const { t } = useUiText();
  return (
    <nav className="home-index" aria-label={t("home.menuAria")}>
      <div className="home-index-group">
        <HomeIndexLink label={t("home.new")} disabled={playDisabled} onClick={onNewGame} />
        <HomeIndexLink
          label={t("home.friends")}
          disabled={playDisabled}
          onClick={onPlayWithFriends}
        />
        <HomeIndexLink label={learningLabel} onClick={onOpenLearn} />
      </div>
      <div className="home-index-group">
        <HomeIndexLink label={t("home.guide")} onClick={onOpenGuide} />
        <HomeIndexLink label={t("home.settings")} onClick={onOpenSettings} />
        <HomeIndexLink label={t("home.stats")} onClick={onOpenResults} />
        <HomeIndexLink label={t("home.rating")} onClick={onOpenRating} />
      </div>
    </nav>
  );
}

type HomeContinueProps = {
  hasResumableGame: boolean;
  disabled: boolean;
  onContinue: () => void;
};

export function HomeContinue({ hasResumableGame, disabled, onContinue }: HomeContinueProps) {
  const { t } = useUiText();
  return (
    <footer className="gazette-home-continue">
      <div className="gazette-home-continue-rule" />
      <div className="gazette-home-continue-body">
        {hasResumableGame ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onContinue}
            className="home-play-button disabled:opacity-45"
          >
            <span>{t("home.continue")}</span>
          </button>
        ) : (
          <p className="gazette-home-continue-idle" aria-hidden="true">
            {t("home.fact")}
          </p>
        )}
      </div>
    </footer>
  );
}
