import { useEffect, useState } from "react";
import { Check, ClipboardPaste, X } from "lucide-react";

import type { Difficulty, Party, PartyMember } from "@/api/types";
import { DifficultyLinks } from "@/components/DifficultyLinks";
import type { PlaySessionLobby } from "@/hooks/playSessionTypes";
import { useUiText } from "@/hooks/useUiText";
import { cn } from "@/lib/classNames";
import { formatDisplayName } from "@/lib/format/displayName";

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  throw new Error("clipboard unavailable");
}

async function readClipboard(): Promise<string> {
  if (navigator.clipboard?.readText) {
    return navigator.clipboard.readText();
  }
  throw new Error("clipboard unavailable");
}

function MemberList({ members }: { members: PartyMember[] }) {
  const { language, t } = useUiText();
  if (members.length === 0) {
    return null;
  }
  return (
    <ul className="party-lobby-members">
      {members.map((member) => (
        <li key={member.user_id}>
          {member.is_host
            ? t("lobby.host", { name: formatDisplayName(member.display_name, language) })
            : formatDisplayName(member.display_name, language)}
        </li>
      ))}
    </ul>
  );
}

export function LobbyClosedNotice({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useUiText();
  return (
    <div className="party-lobby-closed">
      <button
        type="button"
        className="party-lobby-closed-dismiss"
        aria-label={t("lobby.dismiss")}
        onClick={onDismiss}
      >
        <X className="size-4" strokeWidth={1.75} />
      </button>
      <p className="party-lobby-closed-message">{t("lobby.closed")}</p>
    </div>
  );
}

type LobbyChooserProps = {
  busy: boolean;
  onCreate: () => void;
  onChooseJoin: () => void;
};

function LobbyChooser({ busy, onCreate, onChooseJoin }: LobbyChooserProps) {
  const { t } = useUiText();
  return (
    <div className="party-lobby-actions party-lobby-actions-row">
      <button
        type="button"
        className="home-play-button party-lobby-cta"
        disabled={busy}
        onClick={onCreate}
      >
        {t("lobby.create")}
      </button>
      <button
        type="button"
        className="home-play-button party-lobby-cta"
        disabled={busy}
        onClick={onChooseJoin}
      >
        {t("lobby.join")}
      </button>
    </div>
  );
}

type CopyToast = "copied" | "failed" | null;

function useCopiedCode() {
  const [toast, setToast] = useState<CopyToast>(null);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (toast === null) {
      return undefined;
    }
    const timeoutId = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  const copy = async (code: string) => {
    try {
      await copyText(code);
    } catch {
      // Clipboard may be blocked outside a secure context.
      setToast("failed");
      return;
    }
    setPulse(true);
    setToast("copied");
    window.setTimeout(() => setPulse(false), 280);
  };

  return { toast, pulse, copy };
}

function InviteCode({ code, busy }: { code: string; busy: boolean }) {
  const { t } = useUiText();
  const { toast, pulse, copy } = useCopiedCode();
  return (
    <div className="party-lobby-code-wrap">
      <button
        type="button"
        className={cn(
          "party-lobby-code",
          pulse && "party-lobby-code-pulse",
          toast === "copied" && "party-lobby-code-copied",
        )}
        aria-label={t("lobby.copyAria")}
        disabled={busy}
        onClick={() => void copy(code)}
      >
        {code}
      </button>
      <p className="party-lobby-code-hint">{t("lobby.tapCopy")}</p>
      <p
        className={cn(
          "party-lobby-copied-toast",
          toast !== null && "party-lobby-copied-toast-visible",
        )}
        role="status"
        aria-live="polite"
      >
        {toast === "failed" ? t("lobby.copyFail") : t("lobby.copied")}
      </p>
    </div>
  );
}

type HostLobbyProps = {
  party: Party;
  members: PartyMember[];
  busy: boolean;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onStart: () => void;
};

function HostLobby({ party, members, busy, onDifficultyChange, onStart }: HostLobbyProps) {
  const { t } = useUiText();
  const canStart = members.some((member) => !member.is_host);
  return (
    <div className="party-lobby-body">
      <DifficultyLinks difficulty={party.difficulty} onDifficultyChange={onDifficultyChange} />
      <InviteCode code={party.code} busy={busy} />
      <MemberList members={members} />
      <button
        type="button"
        className="home-play-button party-lobby-cta party-lobby-start"
        disabled={busy || !canStart}
        onClick={onStart}
      >
        {busy ? t("lobby.starting") : t("lobby.start")}
      </button>
    </div>
  );
}

type GuestJoinFormProps = {
  joinCode: string;
  busy: boolean;
  onJoinCodeChange: (value: string) => void;
  onJoin: () => void;
};

function GuestJoinForm({ joinCode, busy, onJoinCodeChange, onJoin }: GuestJoinFormProps) {
  const { t } = useUiText();
  return (
    <>
      <label className="party-lobby-label" htmlFor="party-join-code">
        {t("lobby.code")}
      </label>
      <div className="party-lobby-join-row">
        <input
          id="party-join-code"
          value={joinCode}
          onChange={(event) => onJoinCodeChange(event.target.value.toUpperCase())}
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className="party-lobby-input"
          placeholder="ABC123"
        />
        <button
          type="button"
          className="party-lobby-secondary inline-flex items-center gap-1"
          disabled={busy}
          onClick={() => {
            void readClipboard().then((text) =>
              onJoinCodeChange(text.trim().toUpperCase().slice(0, 6)),
            );
          }}
        >
          <ClipboardPaste className="size-3.5" aria-hidden />
          {t("lobby.paste")}
        </button>
      </div>
      <button
        type="button"
        className="home-play-button party-lobby-cta mt-2"
        disabled={busy || joinCode.trim().length < 4}
        onClick={onJoin}
      >
        {t("lobby.join")}
      </button>
    </>
  );
}

type GuestWaitingProps = {
  party: Party;
  members: PartyMember[];
  busy: boolean;
  onLeave: () => void;
};

function GuestWaiting({ party, members, busy, onLeave }: GuestWaitingProps) {
  const { t } = useUiText();
  return (
    <>
      <div className="party-lobby-waiting">
        <Check className="size-5 text-primary" aria-hidden />
        <p>{t("lobby.waiting")}</p>
      </div>
      <MemberList members={members} />
      <DifficultyLinks difficulty={party.difficulty} readOnly />
      <button
        type="button"
        className="party-lobby-secondary mt-2"
        disabled={busy}
        onClick={() => void onLeave()}
      >
        {t("lobby.leave")}
      </button>
    </>
  );
}

function GuestLobby({ lobby }: { lobby: PlaySessionLobby }) {
  const { party, members, busy } = lobby;
  return (
    <div className="party-lobby-body">
      {!lobby.joinedOk || party === null ? (
        <GuestJoinForm
          joinCode={lobby.joinCode}
          busy={busy}
          onJoinCodeChange={lobby.onJoinCodeChange}
          onJoin={lobby.onJoin}
        />
      ) : (
        <GuestWaiting party={party} members={members} busy={busy} onLeave={lobby.onLeave} />
      )}
    </div>
  );
}

function LobbyCheckFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useUiText();
  return (
    <div className="party-lobby-body">
      <div className="party-lobby-waiting">
        <p>{t("lobby.loadFail")}</p>
      </div>
      <button type="button" className="party-lobby-secondary mt-2" onClick={onRetry}>
        {t("common.retry")}
      </button>
    </div>
  );
}

export function LobbyPhaseBody({ lobby }: { lobby: PlaySessionLobby }) {
  const { phase, party } = lobby;
  if (phase === "checking" || phase === "chooser") {
    return (
      <LobbyChooser
        busy={lobby.busy || phase === "checking"}
        onCreate={lobby.onCreate}
        onChooseJoin={lobby.onChooseJoin}
      />
    );
  }
  if (phase === "checkFailed") {
    return <LobbyCheckFailed onRetry={lobby.onRetryCheck} />;
  }
  if (phase === "host" && party !== null) {
    return (
      <HostLobby
        party={party}
        members={lobby.members}
        busy={lobby.busy}
        onDifficultyChange={lobby.onDifficultyChange}
        onStart={lobby.onStart}
      />
    );
  }
  if (phase === "guest") {
    return <GuestLobby lobby={lobby} />;
  }
  return null;
}
