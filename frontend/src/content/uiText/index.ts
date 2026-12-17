import { BE_UI_TEXT } from "@/content/uiText/be";
import { EN_UI_TEXT, type UiTextKey } from "@/content/uiText/en";
import { fillTemplate, type TemplateParams } from "@/content/uiText/fillTemplate";
import { UK_UI_TEXT } from "@/content/uiText/uk";
import type { Language } from "@/lib/i18n/language";

const UI_TEXT: Record<Language, Record<UiTextKey, string>> = {
  en: EN_UI_TEXT,
  be: BE_UI_TEXT,
  uk: UK_UI_TEXT,
};

export function uiText(language: Language, key: UiTextKey, params: TemplateParams = {}): string {
  return fillTemplate(UI_TEXT[language][key], params);
}
