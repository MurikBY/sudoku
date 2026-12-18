import {
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";

import type { GameReview } from "@/api/types";
import type { useReviewReplay } from "@/hooks/useReviewReplay";
import type { useReviewShare } from "@/hooks/useReviewShare";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import type { UiTextKey } from "@/content/uiText/en";
import { renderTemplate } from "@/content/uiText/fillTemplate";
import { uiTemplate } from "@/content/uiText/index";
import { useUiText } from "@/hooks/useUiText";
import { DIFFICULTY_LABEL_KEY, GAME_STATUS_LABEL_KEY } from "@/lib/format/gameLabelKeys";

type ReviewReplay = ReturnType<typeof useReviewReplay>;
type ReviewShare = ReturnType<typeof useReviewShare>;

function MetaSeparator() {
  return (
    <span className="gazette-review-meta-sep" aria-hidden="true">
      ·
    </span>
  );
}

type ReviewMetaProps = {
  review: GameReview;
  onOpenParty?: (partyId: string) => void;
};

export function ReviewMeta({ review, onOpenParty }: ReviewMetaProps) {
  const { t } = useUiText();
  return (
    <div className="gazette-review-meta">
      <div className="gazette-review-meta-row">
        {review.is_party && review.party_id && (
          <>
            <button
              type="button"
              className="gazette-review-party-link"
              onClick={() => {
                if (!onOpenParty) {
                  throw new Error("onOpenParty required for party review");
                }
                if (!review.party_id) {
                  throw new Error("party review missing party_id");
                }
                onOpenParty(review.party_id);
              }}
            >
              {t("common.party")}
            </button>
            <MetaSeparator />
          </>
        )}
        <span>{t(DIFFICULTY_LABEL_KEY[review.difficulty])}</span>
        <MetaSeparator />
        <span className="tabular-nums">{formatElapsedSeconds(review.elapsed_seconds)}</span>
        <MetaSeparator />
        <span>{t(GAME_STATUS_LABEL_KEY[review.status])}</span>
      </div>
      <div className="gazette-review-meta-row">
        <span>
          {t("play.mistakes")}{" "}
          <span className="font-medium tabular-nums">{review.mistakes_count}</span>
        </span>
        <MetaSeparator />
        <span>
          {t("play.hints")} <span className="font-medium tabular-nums">{review.hints_count}</span>
        </span>
        <MetaSeparator />
        <span>
          {t("review.pencil")}{" "}
          <span className="font-medium tabular-nums">{review.pencil_count}</span>
        </span>
      </div>
    </div>
  );
}

function downloadLabelKey(copiedKind: ReviewShare["copiedKind"], isSending: boolean): UiTextKey {
  if (copiedKind === "sent") {
    return "review.sent";
  }
  return isSending ? "review.sending" : "review.download";
}

export function ReviewShareActions({
  shareCode,
  share,
}: {
  shareCode: string;
  share: ReviewShare;
}) {
  const { language, t } = useUiText();
  const { copiedKind, copyError, sendNotice, isSendingBoard } = share;
  return (
    <div className="gazette-review-copy">
      <button
        type="button"
        className="gazette-review-action-btn"
        onClick={() => void share.handleCopyCode()}
      >
        <Clipboard className="size-3.5" strokeWidth={2} />
        {copiedKind === "code" ? t("review.copiedBang") : t("review.copyCode", { code: shareCode })}
      </button>
      <p className="gazette-review-export-line">
        {renderTemplate(uiTemplate(language, "review.export"), {
          copy: (
            <button
              type="button"
              className="gazette-review-export-link"
              onClick={() => void share.handleCopyBoard()}
            >
              {copiedKind === "board" ? t("review.copied") : t("review.copy")}
            </button>
          ),
          download: (
            <button
              type="button"
              className="gazette-review-export-link"
              disabled={isSendingBoard}
              onClick={() => void share.handleDownloadBoard()}
            >
              {t(downloadLabelKey(copiedKind, isSendingBoard))}
            </button>
          ),
        })}
      </p>
      {copyError && <p className="gazette-review-action-error">{t(copyError)}</p>}
      {sendNotice && !copyError && <p className="gazette-review-action-notice">{t(sendNotice)}</p>}
    </div>
  );
}

export function ReplayControls({ replay }: { replay: ReviewReplay }) {
  const { t } = useUiText();
  const { cursor, maxCursor, isPlaying } = replay;
  return (
    <div className="gazette-review-controls">
      <button
        type="button"
        className="gazette-review-control-btn"
        onClick={replay.handleStepToStart}
        disabled={cursor === 0}
        aria-label={t("review.first")}
      >
        <SkipBack className="size-5" strokeWidth={2} />
      </button>
      <button
        type="button"
        className="gazette-review-control-btn"
        onClick={replay.handleStepBack}
        disabled={cursor === 0}
        aria-label={t("review.back")}
      >
        <ChevronLeft className="size-5" strokeWidth={2} />
      </button>
      <button
        type="button"
        className="gazette-review-control-btn gazette-review-control-btn-play"
        onClick={replay.handleTogglePlay}
        disabled={maxCursor === 0}
        aria-label={isPlaying ? t("review.pause") : t("review.play")}
      >
        {isPlaying ? (
          <Pause className="size-5" strokeWidth={2} />
        ) : (
          <Play className="size-5" strokeWidth={2} />
        )}
      </button>
      <button
        type="button"
        className="gazette-review-control-btn"
        onClick={replay.handleStepForward}
        disabled={cursor >= maxCursor}
        aria-label={t("review.fwd")}
      >
        <ChevronRight className="size-5" strokeWidth={2} />
      </button>
      <button
        type="button"
        className="gazette-review-control-btn"
        onClick={replay.handleStepToEnd}
        disabled={cursor >= maxCursor}
        aria-label={t("review.last")}
      >
        <SkipForward className="size-5" strokeWidth={2} />
      </button>
    </div>
  );
}

export function ReplayStepCount({ cursor, maxCursor }: { cursor: number; maxCursor: number }) {
  const { t } = useUiText();
  return (
    <span className="gazette-review-cursor">{t("review.step", { i: cursor, n: maxCursor })}</span>
  );
}

type PlayFromHereProps = {
  available: boolean;
  busy: boolean;
  error: UiTextKey | null;
  onPlay: () => void;
};

export function PlayFromHere({ available, busy, error, onPlay }: PlayFromHereProps) {
  const { t } = useUiText();
  if (!available) {
    return (
      <p className="gazette-review-replay-note">
        {t("review.playFromNo1")}
        <br />
        {t("review.playFromNo2")}
      </p>
    );
  }
  return (
    <div className="gazette-review-actions">
      <button
        type="button"
        className="gazette-review-action-btn gazette-review-action-btn-primary"
        disabled={busy}
        onClick={onPlay}
      >
        {busy ? t("lobby.starting") : t("review.playFrom")}
      </button>
      {error && <p className="gazette-review-action-error">{t(error)}</p>}
    </div>
  );
}
