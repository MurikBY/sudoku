import { HomeIndexLink } from "@/components/HomeIndexLink";
import { useUiText } from "@/hooks/useUiText";
import { formatHomeDate } from "@/lib/i18n/calendar";

const CONTINUE_IDLE_FACT = "A sudoku grid can be filled completely in about 6.67×10²¹ ways.";

export function HomeMasthead() {
  const { language } = useUiText();
  return (
    <header className="gazette-home-masthead home-masthead-panel">
      <p className="gazette-home-kicker">Puzzle edition</p>
      <h1 className="home-masthead home-masthead-title">The Daily Sudoku</h1>
      <p className="home-masthead-date font-mono tracking-[0.04em] text-muted-foreground">
        {formatHomeDate(new Date(), language)}
      </p>
      <div className="gazette-home-masthead-rule" />
    </header>
  );
}

export function PlayLockHint() {
  return (
    <p className="home-play-lock-hint" role="status">
      Another device is playing. Leave the game there, or wait about 30 seconds.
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
  return (
    <nav className="home-index" aria-label="Home">
      <div className="home-index-group">
        <HomeIndexLink label="Start New Game" disabled={playDisabled} onClick={onNewGame} />
        <HomeIndexLink
          label="Play with Friends"
          disabled={playDisabled}
          onClick={onPlayWithFriends}
        />
        <HomeIndexLink label={learningLabel} onClick={onOpenLearn} />
      </div>
      <div className="home-index-group">
        <HomeIndexLink label="Guide" onClick={onOpenGuide} />
        <HomeIndexLink label="Settings" onClick={onOpenSettings} />
        <HomeIndexLink label="My Stats" onClick={onOpenResults} />
        <HomeIndexLink label="Rating" onClick={onOpenRating} />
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
            <span>Continue last game</span>
          </button>
        ) : (
          <p className="gazette-home-continue-idle" aria-hidden="true">
            {CONTINUE_IDLE_FACT}
          </p>
        )}
      </div>
    </footer>
  );
}
