import { GuideAssistPreview } from "@/components/GuideAssistPreview";
import { type GuideRubricId, type InfoGuideCopy } from "@/content/infoGuideCopy";
import { renderGuideMarkedText } from "@/content/renderGuideMarkedText";
import { useUiText } from "@/hooks/useUiText";
import { cn } from "@/lib/classNames";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";
import { assistLabelKey } from "@/lib/play/gameSettings";

type GuideRubricProps = {
  copy: InfoGuideCopy;
  rubricId: GuideRubricId;
  assistIndex: number;
  onAssistIndexChange: (index: number) => void;
  onOpenLearn: () => void;
};

export function GuideRubric({
  copy,
  rubricId,
  assistIndex,
  onAssistIndexChange,
  onOpenLearn,
}: GuideRubricProps) {
  return (
    <div className="gazette-guide-rubric">
      <div className="gazette-guide-rubric-scroll">
        {rubricId === "difficulty" && <DifficultyRubric copy={copy} onOpenLearn={onOpenLearn} />}
        {rubricId === "assists" && (
          <AssistsRubric
            copy={copy}
            assistIndex={assistIndex}
            onAssistIndexChange={onAssistIndexChange}
          />
        )}
        {rubricId === "friends" && <FriendsRubric copy={copy} />}
        {rubricId === "questions" && <QuestionsRubric copy={copy} />}
      </div>
    </div>
  );
}

function DifficultyRubric({ copy, onOpenLearn }: { copy: InfoGuideCopy; onOpenLearn: () => void }) {
  const { t } = useUiText();
  return (
    <div className="gazette-guide-rubric-body gazette-guide-rubric-fill">
      <div className="gazette-guide-levels">
        {copy.difficulty.levels.map((level) => (
          <article key={level.level} className="gazette-guide-level">
            <h3 className="gazette-guide-level-name">{t(DIFFICULTY_LABEL_KEY[level.level])}</h3>
            <p className="gazette-guide-level-tech">{level.techniques}</p>
          </article>
        ))}
      </div>
      <button type="button" className="gazette-guide-difficulty-link" onClick={onOpenLearn}>
        {copy.difficulty.techniquesLink}
      </button>
    </div>
  );
}

type AssistsRubricProps = {
  copy: InfoGuideCopy;
  assistIndex: number;
  onAssistIndexChange: (index: number) => void;
};

function AssistsRubric({ copy, assistIndex, onAssistIndexChange }: AssistsRubricProps) {
  const { t } = useUiText();
  const activeAssist = copy.assists.items[assistIndex];
  if (activeAssist === undefined) {
    throw new Error(`missing guide assist at index ${assistIndex}`);
  }
  return (
    <div className="gazette-guide-rubric-body gazette-guide-rubric-fill gazette-guide-assists">
      <p className="gazette-guide-paragraph">{copy.assists.intro}</p>
      <div className="gazette-guide-assist-names" role="tablist">
        {copy.assists.items.map((item, itemIndex) => (
          <AssistNameTab
            key={item.previewId}
            label={t(assistLabelKey(item.previewId))}
            isActive={itemIndex === assistIndex}
            onSelect={() => onAssistIndexChange(itemIndex)}
          />
        ))}
      </div>
      <div className="gazette-guide-assist-detail">
        <GuideAssistPreview previewId={activeAssist.previewId} />
        <p className="gazette-guide-assist-detail-label">
          {t(assistLabelKey(activeAssist.previewId))}
        </p>
        <p className="gazette-guide-paragraph">{renderGuideMarkedText(activeAssist.description)}</p>
      </div>
    </div>
  );
}

type AssistNameTabProps = {
  label: string;
  isActive: boolean;
  onSelect: () => void;
};

function AssistNameTab({ label, isActive, onSelect }: AssistNameTabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      className={cn("gazette-guide-assist-name", isActive && "gazette-guide-assist-name-active")}
      onClick={onSelect}
    >
      {label}
    </button>
  );
}

function FriendsRubric({ copy }: { copy: InfoGuideCopy }) {
  return (
    <div className="gazette-guide-rubric-body gazette-guide-rubric-fill gazette-guide-friends">
      {copy.friends.sections.map((section) => (
        <section key={section.title} className="gazette-guide-friends-section">
          <h3 className="gazette-guide-friends-heading">{section.title}</h3>
          <p className="gazette-guide-paragraph">{renderGuideMarkedText(section.body)}</p>
        </section>
      ))}
    </div>
  );
}

function QuestionsRubric({ copy }: { copy: InfoGuideCopy }) {
  return (
    <div className="gazette-guide-rubric-body gazette-guide-rubric-fill">
      <ul className="gazette-guide-faq">
        {copy.questions.items.map((item) => (
          <li key={item.question} className="gazette-guide-faq-item">
            <h3 className="gazette-guide-faq-q">{item.question}</h3>
            <p className="gazette-guide-paragraph gazette-guide-faq-a">
              {renderGuideMarkedText(item.answer)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
