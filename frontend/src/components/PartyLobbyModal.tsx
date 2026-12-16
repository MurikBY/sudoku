import { ErrorBanner } from "@/components/ErrorBanner";
import { GazetteDialog, GazetteDialogTitle } from "@/components/GazetteDialog";
import { LobbyClosedNotice, LobbyPhaseBody } from "@/components/PartyLobbyPhases";
import type { PlaySessionLobby } from "@/hooks/playSessionTypes";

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
  return (
    <GazetteDialog
      label="Play with Friends"
      onBack={() => {
        if (!busy) {
          lobbyDismiss(lobby)();
        }
      }}
      onBackdropClick={phase === "closed" ? undefined : lobbyDismiss(lobby)}
    >
      {phase === "closed" ? (
        <LobbyClosedNotice onDismiss={lobby.onDismissClosed} />
      ) : (
        <>
          <GazetteDialogTitle
            title="Play with Friends"
            close={
              phase === "host"
                ? { label: "Cancel lobby", disabled: busy, onClose: onLeave }
                : undefined
            }
          />
          {error && (
            <div className="mt-2">
              <ErrorBanner message={error} onAutoClear={lobby.onClearError} />
            </div>
          )}
          <LobbyPhaseBody lobby={lobby} />
        </>
      )}
    </GazetteDialog>
  );
}
