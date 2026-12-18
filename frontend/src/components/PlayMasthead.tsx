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
  const { language, t } = useUiText();
  if (props.mode.kind === "lesson") {
    return <ScreenHeader title={lessonHudTitle(props.lessonTechnique, language)} />;
  }
  if (props.mode.kind === "analysis") {
    return <ScreenHeader title={t("play.analysis")} />;
  }
  return <GameMasthead {...props} />;
}

// The level is a small label on the left. A party game in progress puts Lobby before it,
// so the middle stays empty in every language.
function GameMasthead(props: PlayMastheadProps) {
  const { t } = useUiText();
  const levelText = t(DIFFICULTY_LABEL_KEY[props.difficulty]);
  const left =
    props.isPlaying && props.isPartyGame ? (
      <div className="gazette-header-party">
        <button
          type="button"
          className="gazette-header-action gazette-header-party-lobby"
          aria-expanded={props.lobbyOpen}
          onClick={props.onToggleLobby}
        >
          {t("play.lobby")}
        </button>
        <span className="gazette-header-party-dot" aria-hidden="true">
          ·
        </span>
        <h1 className="gazette-header-label gazette-header-party-level">{levelText}</h1>
      </div>
    ) : (
      <h1 className="gazette-header-label">{levelText}</h1>
    );
  return (
    <ScreenHeader
      left={left}
      right={
        props.isPlaying && (
          <button type="button" className="gazette-header-action" onClick={props.onTogglePause}>
            {props.isPaused ? t("play.resume") : t("play.pause")}
          </button>
        )
      }
    />
  );
}
