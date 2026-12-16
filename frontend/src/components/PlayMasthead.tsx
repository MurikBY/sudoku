import type { Difficulty } from "@/api/types";
import { ScreenHeader } from "@/components/ScreenHeader";
import { DIFFICULTY_LABEL } from "@/lib/format/difficultyLabel";
import { lessonHudTitle } from "@/lib/play/lessonArticleId";
import type { PlayMode } from "@/lib/play/playMode";

type PlayMastheadProps = {
  mode: PlayMode;
  isPlaying: boolean;
  isPartyGame: boolean;
  difficulty: Difficulty;
  lobbyOpen: boolean;
  isPaused: boolean;
  lessonTechnique: string | null;
  onToggleLobby: () => void;
  onTogglePause: () => void;
};

function playTitle(mode: PlayMode, difficulty: Difficulty, lessonTechnique: string | null): string {
  if (mode.kind === "lesson") {
    return lessonHudTitle(lessonTechnique);
  }
  if (mode.kind === "analysis") {
    return "Analysis mode";
  }
  return DIFFICULTY_LABEL[difficulty];
}

// Lobby and Pause belong to a game in progress; a lesson, an analysis, or a finished game has none.
export function PlayMasthead(props: PlayMastheadProps) {
  const gameInProgress = props.mode.kind === "solo" && props.isPlaying;
  return (
    <ScreenHeader
      title={playTitle(props.mode, props.difficulty, props.lessonTechnique)}
      left={
        gameInProgress &&
        props.isPartyGame && (
          <button
            type="button"
            className="gazette-header-action"
            aria-expanded={props.lobbyOpen}
            onClick={props.onToggleLobby}
          >
            Lobby
          </button>
        )
      }
      right={
        gameInProgress && (
          <button type="button" className="gazette-header-action" onClick={props.onTogglePause}>
            {props.isPaused ? "Resume" : "Pause"}
          </button>
        )
      }
    />
  );
}
