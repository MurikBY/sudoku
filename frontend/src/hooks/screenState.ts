import type { Game, GameReview } from "@/api/types";
import type { GameAssists } from "@/lib/play/gameSettings";
import type { GuideRubricId } from "@/content/infoGuideCopy";
import type { TechniqueArticleId } from "@/content/techniquesGuideCopy";
import type { StatsMode } from "@/hooks/useStatsMode";

type HomeScreen = { name: "home" };

type GuideScreen = {
  name: "info";
  rubricId: GuideRubricId | null;
  openedFrom: "home" | "settings";
};

// Learning opened from a Guide page returns to that page, with the page's own origin.
type LearnScreen = {
  name: "learn";
  articleId: TechniqueArticleId | null;
  openedFrom: HomeScreen | GuideScreen;
};

export type ScreenState =
  | HomeScreen
  | { name: "settings" }
  | { name: "rating" }
  | GuideScreen
  | LearnScreen
  | { name: "stats"; mode: StatsMode; partyId: string | null }
  | { name: "review"; review: GameReview }
  | {
      name: "play";
      game: Game;
      assists: GameAssists;
      paused: boolean;
      analysisReturnReview: GameReview | null;
      lessonReturn: LearnScreen | null;
    };

export type ScreenAction =
  | { type: "leave"; to: "home" | "rating" }
  | { type: "openStats" }
  | { type: "openPartyResults"; partyId: string }
  | { type: "clearStatsParty" }
  | { type: "openSettings" }
  | { type: "openLearn" }
  | { type: "setLearnArticle"; articleId: TechniqueArticleId | null }
  | { type: "backFromLearn" }
  | { type: "openGuide"; rubricId: GuideRubricId | null }
  | { type: "setGuideRubric"; rubricId: GuideRubricId | null }
  | { type: "backFromGuide" }
  | { type: "openReview"; review: GameReview }
  | { type: "backFromReview" }
  | { type: "startPlay"; game: Game; assists: GameAssists }
  | { type: "startAnalysis"; game: Game; assists: GameAssists; review: GameReview }
  | { type: "finishAnalysis" }
  | {
      type: "startLesson";
      game: Game;
      assists: GameAssists;
      articleId: TechniqueArticleId;
    }
  | { type: "backFromLesson" }
  | { type: "setPaused"; paused: boolean };

export const initialScreenState: ScreenState = { name: "home" };

function reject(action: ScreenAction, screen: ScreenState): never {
  throw new Error(`${action.type} is illegal on ${screen.name}`);
}

function playState(
  game: Game,
  assists: GameAssists,
  analysisReturnReview: GameReview | null,
  lessonReturn: LearnScreen | null,
): ScreenState {
  return {
    name: "play",
    game,
    assists,
    paused: false,
    analysisReturnReview,
    lessonReturn,
  };
}

function guideOrigin(screen: ScreenState): GuideScreen["openedFrom"] {
  return screen.name === "settings" ? "settings" : "home";
}

function learnOrigin(screen: ScreenState): LearnScreen["openedFrom"] {
  return screen.name === "info" ? screen : { name: "home" };
}

function guideBackTarget(screen: GuideScreen): ScreenState {
  if (screen.rubricId === null) {
    return { name: "home" };
  }
  if (screen.openedFrom === "settings") {
    return { name: "settings" };
  }
  return { ...screen, rubricId: null };
}

// A lesson keeps the origin of the Learning screen it was started from, so Back after it still
// leads where that screen would. A lesson that starts after Learning was left counts as Home's.
function lessonOrigin(screen: ScreenState): LearnScreen["openedFrom"] {
  if (screen.name === "learn") {
    return screen.openedFrom;
  }
  if (screen.name === "play" && screen.lessonReturn !== null) {
    return screen.lessonReturn.openedFrom;
  }
  return { name: "home" };
}

function lessonReturn(screen: ScreenState, articleId: TechniqueArticleId): LearnScreen {
  return { name: "learn", articleId, openedFrom: lessonOrigin(screen) };
}

export function screenReducer(screen: ScreenState, action: ScreenAction): ScreenState {
  switch (action.type) {
    case "leave":
      return { name: action.to };
    case "openStats":
      return { name: "stats", mode: "solo", partyId: null };
    case "openPartyResults":
      return { name: "stats", mode: "pvp", partyId: action.partyId };
    case "clearStatsParty":
      if (screen.name !== "stats") {
        return reject(action, screen);
      }
      return { ...screen, partyId: null };
    case "openSettings":
      return { name: "settings" };
    case "openLearn":
      return { name: "learn", articleId: null, openedFrom: learnOrigin(screen) };
    case "setLearnArticle":
      if (screen.name !== "learn") {
        return reject(action, screen);
      }
      return { ...screen, articleId: action.articleId };
    case "backFromLearn":
      if (screen.name !== "learn" || screen.articleId !== null) {
        return reject(action, screen);
      }
      return screen.openedFrom;
    case "openGuide":
      return { name: "info", rubricId: action.rubricId, openedFrom: guideOrigin(screen) };
    case "setGuideRubric":
      if (screen.name !== "info") {
        return reject(action, screen);
      }
      return { ...screen, rubricId: action.rubricId };
    case "backFromGuide":
      if (screen.name !== "info") {
        return reject(action, screen);
      }
      return guideBackTarget(screen);
    case "openReview":
      return { name: "review", review: action.review };
    case "backFromReview":
      if (screen.name !== "review") {
        return reject(action, screen);
      }
      return { name: "stats", mode: "pvp", partyId: screen.review.party_id };
    case "startPlay":
      return playState(action.game, action.assists, null, null);
    case "startAnalysis":
      return playState(action.game, action.assists, action.review, null);
    case "finishAnalysis":
      if (screen.name !== "play") {
        return reject(action, screen);
      }
      if (screen.analysisReturnReview !== null) {
        return { name: "review", review: screen.analysisReturnReview };
      }
      return { name: "stats", mode: "pvp", partyId: null };
    case "startLesson":
      return playState(action.game, action.assists, null, lessonReturn(screen, action.articleId));
    case "backFromLesson":
      if (screen.name !== "play" || screen.lessonReturn === null) {
        return reject(action, screen);
      }
      return screen.lessonReturn;
    case "setPaused":
      if (screen.name !== "play") {
        return reject(action, screen);
      }
      return { ...screen, paused: action.paused };
    default: {
      const unknownAction: never = action;
      return unknownAction;
    }
  }
}
