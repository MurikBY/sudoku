import { createContext, useContext } from "react";

import type { UiTextKey } from "@/content/uiText/en";
import type { TemplateParams } from "@/content/uiText/fillTemplate";
import type { Language } from "@/lib/i18n/language";

type UiTextContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: UiTextKey, params?: TemplateParams) => string;
};

export type UiTextTranslate = UiTextContextValue["t"];

export const UiTextContext = createContext<UiTextContextValue | null>(null);

export function useUiText(): UiTextContextValue {
  const value = useContext(UiTextContext);
  if (value === null) {
    throw new Error("useUiText must be used inside LanguageProvider");
  }
  return value;
}
