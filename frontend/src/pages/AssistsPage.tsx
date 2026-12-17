import { AppearancePicker, AssistToggleList, AssistsFooter } from "@/components/AssistsSections";
import { LanguagePicker } from "@/components/LanguagePicker";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";
import type { AssistKey, AssistRow, GameAssists } from "@/lib/play/gameSettings";

type AssistsPageProps = {
  assists: GameAssists;
  assistRows: AssistRow[];
  onAssistToggle: (key: AssistKey) => void;
  onOpenGuideAssists: () => void;
  onGoHome: () => void;
};

export function AssistsPage({
  assists,
  assistRows,
  onAssistToggle,
  onOpenGuideAssists,
  onGoHome,
}: AssistsPageProps) {
  const { t } = useUiText();
  useTelegramBack(onGoHome);
  return (
    <div className="gazette-home">
      <ScreenHeader title={t("settings.title")} />

      <div className="gazette-stats-ledger gazette-guide-ledger gazette-guide-ledger-toc gazette-assists-page">
        <section className="gazette-home-module gazette-home-module-settings">
          <LanguagePicker />
          <AppearancePicker />
          <p className="gazette-assists-intro">{t("settings.intro")}</p>
          <AssistToggleList
            assists={assists}
            assistRows={assistRows}
            onAssistToggle={onAssistToggle}
          />
          <AssistsFooter onOpenGuideAssists={onOpenGuideAssists} />
        </section>
      </div>
    </div>
  );
}
