import { ScreenHeader } from "@/components/ScreenHeader";
import { TechniquesGuide } from "@/components/TechniquesGuide";
import { useLearnNavigation } from "@/hooks/useLearnNavigation";
import { useLearnProgress } from "@/hooks/useLearnProgress";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";
import { techniqueArticle, type TechniqueArticleId } from "@/content/techniquesGuideCopy";
import type { UiTextKey } from "@/content/uiText/en";

type LearnPageProps = {
  onBackFromList: () => void;
  articleId: TechniqueArticleId | null;
  onArticleIdChange: (articleId: TechniqueArticleId | null) => void;
  onPracticeThis: (technique: TechniqueArticleId) => void;
  practiceBusy: boolean;
  practiceError: UiTextKey | null;
};

export function LearnPage({
  onBackFromList,
  articleId,
  onArticleIdChange,
  onPracticeThis,
  practiceBusy,
  practiceError,
}: LearnPageProps) {
  const { language, t } = useUiText();
  const navigation = useLearnNavigation({ articleId, onArticleIdChange });
  const { progressError, progressByTechnique } = useLearnProgress(articleId);
  useTelegramBack(articleId === null ? onBackFromList : navigation.goBack);

  const article = articleId === null ? null : techniqueArticle(language, articleId);

  return (
    <div className="gazette-home">
      <ScreenHeader title={article === null ? t("learn.title") : article.name} />
      <div
        className={
          articleId === null
            ? "gazette-stats-ledger gazette-guide-ledger gazette-guide-ledger-index"
            : "gazette-stats-ledger gazette-guide-ledger"
        }
      >
        <div key={navigation.paneKey} className="gazette-guide-pane">
          <div className="gazette-guide-rubric">
            {articleId === null && progressError !== null && (
              <p className="gazette-guide-paragraph gazette-guide-technique-error">
                {t(progressError)}
              </p>
            )}
            {(articleId !== null || progressByTechnique !== null) && (
              <TechniquesGuide
                lang={language}
                articleId={articleId}
                progressByTechnique={progressByTechnique}
                onOpenArticle={navigation.openArticle}
                onOpenLinkedArticle={navigation.openLinkedArticle}
                onPracticeThis={onPracticeThis}
                practiceBusy={practiceBusy}
                practiceError={practiceError}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
