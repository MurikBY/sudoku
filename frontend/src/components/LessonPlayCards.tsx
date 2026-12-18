import { useUiText, type UiTextTranslate } from "@/hooks/useUiText";
import { lessonArticleId } from "@/lib/play/lessonArticleId";
import type { PlayMode } from "@/lib/play/playMode";
import { lessonStartBrief, techniqueArticle } from "@/content/techniquesGuideCopy";
import type { UiTextKey } from "@/content/uiText/en";
import type { Language } from "@/lib/i18n/language";

function LessonBriefCard({
  technique,
  onDismiss,
}: {
  technique: string | null;
  onDismiss: () => void;
}) {
  const { language } = useUiText();
  if (technique === null) {
    throw new Error("lesson game missing lesson_technique");
  }
  const brief = lessonStartBrief(language, lessonArticleId(technique));
  return (
    <div
      className="lesson-brief-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-brief-title"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="lesson-brief-card">
        <p id="lesson-brief-title" className="lesson-brief-title">
          {brief.title}
        </p>
        <p className="lesson-brief-body">{brief.body}</p>
        <button type="button" className="lesson-brief-action" onClick={onDismiss}>
          {brief.gotIt}
        </button>
      </div>
    </div>
  );
}

function lessonSuccessBody(technique: string, language: Language, t: UiTextTranslate): string {
  const articleId = lessonArticleId(technique);
  if (articleId === "pencil") {
    return t("learn.pencilDone");
  }
  return t("learn.thatWas", { technique: techniqueArticle(language, articleId).name });
}

function LessonSuccessCard({
  technique,
  practiceBusy,
  practiceError,
  onKeepSolving,
  onTryAnotherPuzzle,
  onBackToGuide,
}: {
  technique: string | null;
  practiceBusy: boolean;
  practiceError: UiTextKey | null;
  onKeepSolving: () => void;
  onTryAnotherPuzzle: () => void;
  onBackToGuide: () => void;
}) {
  const { language, t } = useUiText();
  if (technique === null) {
    throw new Error("lesson game missing lesson_technique");
  }
  return (
    <div
      className="lesson-brief-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-success-title"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="lesson-brief-card lesson-brief-card-success">
        <div className="lesson-success-copy">
          <p id="lesson-success-title" className="lesson-brief-title">
            {t("learn.correct")}
          </p>
          <p className="lesson-brief-body">{lessonSuccessBody(technique, language, t)}</p>
        </div>
        {practiceError !== null && (
          <p className="gazette-guide-paragraph gazette-guide-technique-error">
            {t(practiceError)}
          </p>
        )}
        <div className="lesson-brief-actions">
          <button type="button" className="lesson-brief-action" onClick={onKeepSolving}>
            {t("learn.continue")}
          </button>
          <button
            type="button"
            className="lesson-brief-action"
            disabled={practiceBusy}
            onClick={onTryAnotherPuzzle}
          >
            {t("learn.another")}
          </button>
          <button type="button" className="lesson-brief-action" onClick={onBackToGuide}>
            {t("learn.return")}
          </button>
        </div>
      </div>
    </div>
  );
}

type PlayLessonCardsProps = {
  mode: PlayMode;
  technique: string | null;
  showBrief: boolean;
  showSuccess: boolean;
  onDismissBrief: () => void;
  onKeepSolving: () => void;
};

export function PlayLessonCards({
  mode,
  technique,
  showBrief,
  showSuccess,
  onDismissBrief,
  onKeepSolving,
}: PlayLessonCardsProps) {
  return (
    <>
      {showBrief && <LessonBriefCard technique={technique} onDismiss={onDismissBrief} />}
      {mode.kind === "lesson" && showSuccess && (
        <LessonSuccessCard
          technique={technique}
          practiceBusy={mode.practiceBusy}
          practiceError={mode.practiceError}
          onKeepSolving={onKeepSolving}
          onTryAnotherPuzzle={mode.onTryAnotherPuzzle}
          onBackToGuide={mode.onBackToGuide}
        />
      )}
    </>
  );
}
