import type { Difficulty, GameStatus } from "@/api/types";
import type { UiTextKey } from "@/content/uiText/en";

export const DIFFICULTY_LABEL_KEY: Record<Difficulty, UiTextKey> = {
  easy: "diff.easy",
  medium: "diff.medium",
  hard: "diff.hard",
};

export const GAME_STATUS_LABEL_KEY: Record<GameStatus, UiTextKey> = {
  in_progress: "status.progress",
  completed: "status.done",
  abandoned: "status.left",
};
