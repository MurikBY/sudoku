import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { LanguageFlag } from "@/components/LanguageFlag";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";
import { cn } from "@/lib/classNames";
import {
  LANGUAGE_BADGE,
  LANGUAGE_NATIVE_NAME,
  LANGUAGES,
  type Language,
} from "@/lib/i18n/language";

// The right action of the Settings header: the flag of the current language opens the list.
export function SettingsLanguageMenu() {
  const { language, setLanguage, t } = useUiText();
  const [open, setOpen] = useState(false);
  useTelegramBack(open ? () => setOpen(false) : null);

  return (
    <div className="gazette-lang-menu">
      <button
        type="button"
        className="gazette-header-action gazette-lang-menu-button"
        aria-label={t("settings.langAria", { name: LANGUAGE_NATIVE_NAME[language] })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <LanguageFlag language={language} className="gazette-lang-menu-flag" />
        <ChevronDown className="gazette-lang-menu-chevron" strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <LanguageMenuList
          current={language}
          label={t("settings.language")}
          onChoose={(choice) => {
            setOpen(false);
            setLanguage(choice);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </div>
  );
}

type LanguageMenuListProps = {
  current: Language;
  label: string;
  onChoose: (language: Language) => void;
  onDismiss: () => void;
};

function LanguageMenuList({ current, label, onChoose, onDismiss }: LanguageMenuListProps) {
  return (
    <>
      <div className="gazette-lang-menu-backdrop" role="presentation" onClick={onDismiss} />
      <ul className="gazette-lang-menu-list" role="menu" aria-label={label}>
        {LANGUAGES.map((option) => (
          <li key={option} role="none">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={option === current}
              className={cn(
                "gazette-lang-menu-item",
                option === current && "gazette-lang-menu-item-active",
              )}
              onClick={() => onChoose(option)}
            >
              <LanguageFlag language={option} className="gazette-lang-menu-flag" />
              <span>{LANGUAGE_BADGE[option]}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
