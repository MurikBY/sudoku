import type { UiTextKey } from "@/content/uiText/en";
import { useUiText } from "@/hooks/useUiText";
import type { GameAssists, AssistKey } from "@/lib/play/gameSettings";
import { ASSIST_ROWS } from "@/lib/play/gameSettings";

const ASSIST_DETAIL_GROUPS: {
  titleKey: UiTextKey;
  keys: AssistKey[];
}[] = [
  {
    titleKey: "assist.group",
    keys: [
      "highlightPeers",
      "highlightSameDigit",
      "mistakeFeedback",
      "dimCompletedDigits",
      "unitCompleteAnimation",
      "autoClearNotes",
      "stickyDigit",
    ],
  },
];

function assistLabelKey(key: AssistKey): UiTextKey {
  const row = ASSIST_ROWS.find((item) => item.key === key);
  if (!row) {
    throw new Error(`unknown assist key: ${key}`);
  }
  return row.labelKey;
}

export function AssistsDetailGroups({ assists }: { assists: GameAssists }) {
  const { t } = useUiText();
  return (
    <div className="assists-detail">
      {ASSIST_DETAIL_GROUPS.map((group) => (
        <div key={group.titleKey} className="assists-detail-group">
          <p className="assists-detail-group-title">{t(group.titleKey)}</p>
          <ul className="assists-detail-list">
            {group.keys.map((key) => {
              const isOn = assists[key];
              return (
                <li key={key} className="assists-detail-row">
                  <span className="assists-detail-label">{t(assistLabelKey(key))}</span>
                  <span
                    className={
                      isOn ? "assists-detail-state assists-detail-state-on" : "assists-detail-state"
                    }
                  >
                    {isOn ? t("common.on") : t("common.off")}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
