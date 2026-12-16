import { X } from "lucide-react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { LobbyClosedNotice, LobbyPhaseBody } from "@/components/PartyLobbyPhases";
import type { PlaySessionLobby } from "@/hooks/playSessionTypes";
import { useTelegramBack } from "@/hooks/useTelegramBack";

// Tap outside and the back arrow: the host cancels the lobby, a guest leaves it, a choice closes.
function lobbyDismiss(lobby: PlaySessionLobby): () => void {
  if (lobby.phase === "host" || lobby.phase === "guest") {
    return lobby.onLeave;
  }
  if (lobby.phase === "closed") {
    return lobby.onDismissClosed;
  }
  return lobby.onClose;
}

type PartyLobbyModalProps = {
  lobby: PlaySessionLobby;
};

export function PartyLobbyModal({ lobby }: PartyLobbyModalProps) {
  if (!lobby.open) {
    return null;
  }
  return <OpenPartyLobbyModal lobby={lobby} />;
}

function OpenPartyLobbyModal({ lobby }: PartyLobbyModalProps) {
  const { phase, busy, error, onLeave } = lobby;
  useTelegramBack(() => {
    if (!busy) {
      lobbyDismiss(lobby)();
    }
  });
  return (
    <div
      className="party-lobby-backdrop"
      role="presentation"
      onClick={phase === "closed" ? undefined : lobbyDismiss(lobby)}
    >
      <div
        className="party-lobby-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Play with Friends"
        onClick={(event) => event.stopPropagation()}
      >
        {phase === "closed" ? (
          <LobbyClosedNotice onDismiss={lobby.onDismissClosed} />
        ) : (
          <>
            {phase === "host" && (
              <button
                type="button"
                className="party-lobby-dismiss"
                aria-label="Cancel lobby"
                disabled={busy}
                onClick={() => void onLeave()}
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            )}
            <h2 className="party-lobby-title">Play with Friends</h2>
            {error && (
              <div className="mt-2">
                <ErrorBanner message={error} onAutoClear={lobby.onClearError} />
              </div>
            )}
            <LobbyPhaseBody lobby={lobby} />
          </>
        )}
      </div>
    </div>
  );
}
