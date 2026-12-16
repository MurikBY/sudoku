import { useEffect, useEffectEvent } from "react";

import type { Difficulty, Game } from "@/api/types";
import { DifficultyLinks } from "@/components/DifficultyLinks";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GazetteDialog, GazetteDialogTitle } from "@/components/GazetteDialog";
import { DIFFICULTY_LABEL } from "@/lib/format/difficultyLabel";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";

type NewGameDialogProps = {
  difficulty: Difficulty;
  resumableGame: Game | null;
  starting: boolean;
  error: string | null;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStart: () => void;
  onClose: () => void;
  onClearError: () => void;
};

// While a game is being set up the window cannot be closed, so it never starts behind Home.
export function NewGameDialog(props: NewGameDialogProps) {
  const { starting, resumableGame } = props;
  // The window's error goes with the window, whatever closes it.
  const clearError = useEffectEvent(() => props.onClearError());
  useEffect(() => () => clearError(), []);
  const closeUnlessStarting = () => {
    if (!starting) {
      props.onClose();
    }
  };
  return (
    <GazetteDialog
      label="New game"
      className="gazette-new-game-panel"
      onBack={closeUnlessStarting}
      onBackdropClick={closeUnlessStarting}
    >
      <GazetteDialogTitle
        title="New game"
        close={{ label: "Close", disabled: starting, onClose: props.onClose }}
      />
      <div className="gazette-new-game-body">
        {resumableGame !== null && (
          <p className="gazette-new-game-warning">
            Your {DIFFICULTY_LABEL[resumableGame.difficulty]} game (
            {formatElapsedSeconds(resumableGame.elapsed_seconds)}) will end.
          </p>
        )}
        {props.error !== null && (
          <ErrorBanner message={props.error} onAutoClear={props.onClearError} />
        )}
        <DifficultyLinks
          difficulty={props.difficulty}
          onDifficultyChange={props.onDifficultyChange}
        />
        <button
          type="button"
          className="home-play-button gazette-new-game-start"
          disabled={starting}
          onClick={props.onStart}
        >
          {starting ? "Setting the type…" : "Start game"}
        </button>
      </div>
    </GazetteDialog>
  );
}
