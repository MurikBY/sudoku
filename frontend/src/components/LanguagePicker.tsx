import { LanguageFlag } from "@/components/LanguageFlag";
import { useUiText } from "@/hooks/useUiText";
import { cn } from "@/lib/classNames";
import { LANGUAGE_BADGE, LANGUAGE_NATIVE_NAME, LANGUAGES } from "@/lib/i18n/language";

export function LanguagePicker() {
  const { language, setLanguage, t } = useUiText();
  return (
    <div className="gazette-assists-choice">
      <p className="gazette-assists-choice-kicker">{t("settings.language")}</p>
      <div className="home-difficulty-row">
        {LANGUAGES.map((option, index) => (
          <span key={option} className="inline-flex items-center">
            {index > 0 && (
              <span className="home-difficulty-sep" aria-hidden="true">
                •
              </span>
            )}
            <button
              type="button"
              aria-pressed={language === option}
              aria-label={t("settings.langAria", { name: LANGUAGE_NATIVE_NAME[option] })}
              onClick={() => setLanguage(option)}
              className={cn(
                "home-difficulty-link gazette-language-choice",
                language === option && "home-difficulty-link-active",
              )}
            >
              <LanguageFlag language={option} className="gazette-language-flag" />
              {LANGUAGE_BADGE[option]}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
