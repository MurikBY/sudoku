import type { GameStatus, PartyResultPlayer } from "@/api/types";
import { uiText } from "@/content/uiText/index";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import type { Language } from "@/lib/i18n/language";

export function partyPlayerTimeLabel(player: PartyResultPlayer, language: Language): string {
  if (player.status === "abandoned") {
    return uiText(language, "party.left");
  }
  if (player.status === "completed" && typeof player.elapsed_seconds === "number") {
    return formatElapsedSeconds(player.elapsed_seconds);
  }
  return "–";
}

export function partyPlayerStatLabel(
  player: PartyResultPlayer,
  field: "mistakes_count" | "hints_count" | "pencil_count",
): string {
  const value = player[field];
  if (player.status !== "completed" || value === null || value === undefined) {
    return "–";
  }
  return String(value);
}

export function partyHasOpenPlayers(players: ReadonlyArray<{ status: GameStatus }>): boolean {
  return players.some((player) => player.status === "in_progress");
}
