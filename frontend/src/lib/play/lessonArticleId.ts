import {
  TECHNIQUE_ARTICLE_ORDER,
  techniqueArticle,
  type TechniqueArticleId,
} from "@/content/techniquesGuideCopy";
import type { Language } from "@/lib/i18n/language";

export function lessonArticleId(technique: string | null): TechniqueArticleId {
  if (technique === null) {
    throw new Error("lesson game missing lesson_technique");
  }
  if (!(TECHNIQUE_ARTICLE_ORDER as readonly string[]).includes(technique)) {
    throw new Error(`unknown lesson technique: ${technique}`);
  }
  return technique as TechniqueArticleId;
}

// Technique names stay English in every language; only the pencil marks article is translated.
export function lessonHudTitle(technique: string | null, language: Language): string {
  return techniqueArticle(language, lessonArticleId(technique)).name;
}
