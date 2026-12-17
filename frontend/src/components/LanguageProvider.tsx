import { useMemo, type ReactNode } from "react";

import type { UiTextKey } from "@/content/uiText/en";
import type { TemplateParams } from "@/content/uiText/fillTemplate";
import { uiText } from "@/content/uiText/index";
import { UiTextContext } from "@/hooks/useUiText";
import type { Language } from "@/lib/i18n/language";

type LanguageProviderProps = {
  language: Language;
  setLanguage: (language: Language) => void;
  children: ReactNode;
};

export function LanguageProvider({ language, setLanguage, children }: LanguageProviderProps) {
  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key: UiTextKey, params?: TemplateParams) => uiText(language, key, params),
    }),
    [language, setLanguage],
  );
  return <UiTextContext.Provider value={value}>{children}</UiTextContext.Provider>;
}
