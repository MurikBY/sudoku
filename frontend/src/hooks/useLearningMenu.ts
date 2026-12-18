import { useQuery } from "@tanstack/react-query";

import { fetchLessonProgress } from "@/api/games";
import type { LessonProgressResponse } from "@/api/types";
import { useUiText } from "@/hooks/useUiText";
import { queryLoadError, queryLoadReconnecting } from "@/lib/api/queryLoadStatus";
import { completedLessonTally, lessonProgressByTechnique } from "@/content/techniquesGuideCopy";

function lessonTally(payload: LessonProgressResponse | undefined) {
  if (payload === undefined) {
    return null;
  }
  return completedLessonTally(lessonProgressByTechnique(payload.items));
}

// The home menu shows lesson progress next to Learning once it loads.
export function useLearningMenu() {
  const { t } = useUiText();
  const progressQuery = useQuery({
    queryKey: ["lesson-progress"],
    queryFn: () => fetchLessonProgress(),
  });
  const tally = lessonTally(progressQuery.data);
  return {
    // Until the progress loads, the row is the screen's title without a tally.
    label:
      tally === null
        ? t("learn.title")
        : t("home.learning", { done: tally.completed, total: tally.total }),
    error: queryLoadError(progressQuery),
    reconnecting: queryLoadReconnecting(progressQuery),
  };
}
