import type { Difficulty } from "@/api/types";
import { ErrorBanner } from "@/components/ErrorBanner";
import { HomeContinue, HomeIndex, HomeMasthead, PlayLockHint } from "@/components/HomeSections";
import { HomeWatermarkGrid } from "@/components/HomeWatermarkGrid";
import { NewGameDialog } from "@/components/NewGameDialog";
import type { PlaySessionHome } from "@/hooks/playSessionTypes";
import { useLearningMenu } from "@/hooks/useLearningMenu";
import { useNewGameDialog } from "@/hooks/useNewGameDialog";

type HomePageProps = {
  difficulty: Difficulty;
  home: PlaySessionHome;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onOpenResults: () => void;
  onOpenRating: () => void;
  onOpenSettings: () => void;
  onOpenLearn: () => void;
  onOpenGuide: () => void;
};

type HomeBannerProps = {
  home: PlaySessionHome;
  learning: ReturnType<typeof useLearningMenu>;
};

function HomeBanner({ home, learning }: HomeBannerProps) {
  const { error } = home;
  const message = error ?? learning.error;
  if (message === null) {
    return null;
  }
  const reconnecting = error !== null ? home.reconnecting : learning.reconnecting;
  return (
    <div className="px-4 pt-2">
      <ErrorBanner
        message={message}
        reconnecting={reconnecting}
        onAutoClear={error !== null && !reconnecting ? home.clearError : undefined}
      />
    </div>
  );
}

export function HomePage({
  difficulty,
  home,
  onDifficultyChange,
  onOpenResults,
  onOpenRating,
  onOpenSettings,
  onOpenLearn,
  onOpenGuide,
}: HomePageProps) {
  const { playLocked } = home;
  const playActionsDisabled = home.loading || home.starting || playLocked;
  const learning = useLearningMenu();
  const newGame = useNewGameDialog({ playLocked, onClose: home.clearActionError });

  return (
    <div className="gazette-home gazette-home-watermark">
      <HomeWatermarkGrid />

      <div className="gazette-home-foreground">
        <HomeMasthead />
        {/* The open window shows the errors of its own start; the rest wait until it closes. */}
        {!newGame.open && <HomeBanner home={home} learning={learning} />}

        <div className="gazette-home-sheet">
          {playLocked && <PlayLockHint />}
          <HomeIndex
            learningLabel={learning.label}
            playDisabled={playActionsDisabled}
            onNewGame={newGame.show}
            onPlayWithFriends={home.playWithFriends}
            onOpenLearn={onOpenLearn}
            onOpenGuide={onOpenGuide}
            onOpenSettings={onOpenSettings}
            onOpenResults={onOpenResults}
            onOpenRating={onOpenRating}
          />
        </div>

        <HomeContinue
          hasResumableGame={home.resumableGame !== null}
          disabled={playActionsDisabled}
          onContinue={home.continueGame}
        />
      </div>

      {newGame.open && (
        <NewGameDialog
          difficulty={difficulty}
          resumableGame={home.resumableGame}
          starting={home.starting}
          error={home.actionError}
          onDifficultyChange={onDifficultyChange}
          onStart={home.startNew}
          onClose={newGame.close}
          onClearError={home.clearActionError}
        />
      )}
    </div>
  );
}
