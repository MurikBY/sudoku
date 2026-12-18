import type { Difficulty } from "@/api/types";
import { ScreenHeader } from "@/components/ScreenHeader";
import { lessonHudTitle } from "@/lib/play/lessonArticleId";
import type { PlayMode } from "@/lib/play/playMode";
import { useUiText } from "@/hooks/useUiText";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";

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

// Lobby and Pause belong to a game in progress; a lesson, an analysis, or a finished game has none.
export function PlayMasthead(props: PlayMastheadProps) {
  if (props.mode.kind === "lesson") {
    return <ScreenHeader title={lessonHudTitle(props.lessonTechnique)} />;
  }
  if (props.mode.kind === "analysis") {
    return <ScreenHeader title="Analysis mode" />;
  }
  return <GameMasthead {...props} />;
}

// The level is a small label: on the left, or in the middle while Lobby takes the left.
function GameMasthead(props: PlayMastheadProps) {
  const { t } = useUiText();
  const level = (
    <h1 className="gazette-header-label">{t(DIFFICULTY_LABEL_KEY[props.difficulty])}</h1>
  );
  const lobby = props.isPlaying && props.isPartyGame && (
    <button
      type="button"
      className="gazette-header-action"
      aria-expanded={props.lobbyOpen}
      onClick={props.onToggleLobby}
    >
      Lobby
    </button>
  );
  return (
    <ScreenHeader
      title={lobby ? level : undefined}
      left={lobby || level}
      right={
        props.isPlaying && (
          <button type="button" className="gazette-header-action" onClick={props.onTogglePause}>
            {props.isPaused ? "Resume" : "Pause"}
          </button>
        )
      }
    />
  );
}
