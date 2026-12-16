import { describe, expect, it } from "vitest";

import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import {
  initialScreenState,
  screenReducer,
  type ScreenAction,
  type ScreenState,
} from "@/hooks/screenState";
import { gameFixture, gameReviewFixture } from "@/test/fixtures";

function startLesson(): ScreenAction {
  return {
    type: "startLesson",
    game: gameFixture({ is_lesson: true }),
    assists: DEFAULT_ASSISTS,
    articleId: "naked_single",
  };
}

describe("screenReducer", () => {
  it("leaves to home or rating from any screen", () => {
    const playing = screenReducer(initialScreenState, {
      type: "startPlay",
      game: gameFixture(),
      assists: DEFAULT_ASSISTS,
    });
    expect(screenReducer(playing, { type: "leave", to: "home" })).toEqual({ name: "home" });
    expect(screenReducer(playing, { type: "leave", to: "rating" })).toEqual({ name: "rating" });
  });

  it("opens stats on the solo list", () => {
    expect(screenReducer(initialScreenState, { type: "openStats" })).toEqual({
      name: "stats",
      mode: "solo",
      partyId: null,
    });
  });

  it("opens party results", () => {
    expect(
      screenReducer(initialScreenState, { type: "openPartyResults", partyId: "party-1" }),
    ).toEqual({ name: "stats", mode: "pvp", partyId: "party-1" });
  });

  it("clears the stats party id and keeps the mode", () => {
    const stats: ScreenState = { name: "stats", mode: "pvp", partyId: "party-1" };
    expect(screenReducer(stats, { type: "clearStatsParty" })).toEqual({
      name: "stats",
      mode: "pvp",
      partyId: null,
    });
  });

  it("opens settings", () => {
    expect(screenReducer(initialScreenState, { type: "openSettings" })).toEqual({
      name: "settings",
    });
  });

  it("opens the learn list", () => {
    expect(screenReducer(initialScreenState, { type: "openLearn" })).toEqual({
      name: "learn",
      articleId: null,
      openedFrom: { name: "home" },
    });
  });

  it("sets the learn article", () => {
    const learn = screenReducer(initialScreenState, { type: "openLearn" });
    expect(screenReducer(learn, { type: "setLearnArticle", articleId: "naked_single" })).toEqual({
      name: "learn",
      articleId: "naked_single",
      openedFrom: { name: "home" },
    });
  });

  it("opens a guide rubric", () => {
    expect(screenReducer(initialScreenState, { type: "openGuide", rubricId: null })).toEqual({
      name: "info",
      rubricId: null,
      openedFrom: "home",
    });
  });

  it("sets the guide rubric", () => {
    const info = screenReducer(initialScreenState, { type: "openGuide", rubricId: null });
    expect(screenReducer(info, { type: "setGuideRubric", rubricId: "assists" })).toEqual({
      name: "info",
      rubricId: "assists",
      openedFrom: "home",
    });
  });

  it("opens a review", () => {
    const opened = gameReviewFixture("party-1");
    expect(screenReducer(initialScreenState, { type: "openReview", review: opened })).toEqual({
      name: "review",
      review: opened,
    });
  });

  it("returns from a review to that party, or to the games list when it has none", () => {
    const withParty = screenReducer(initialScreenState, {
      type: "openReview",
      review: gameReviewFixture("party-1"),
    });
    expect(screenReducer(withParty, { type: "backFromReview" })).toEqual({
      name: "stats",
      mode: "pvp",
      partyId: "party-1",
    });
    const staleParty = screenReducer(initialScreenState, {
      type: "openPartyResults",
      partyId: "old",
    });
    const withoutParty = screenReducer(staleParty, {
      type: "openReview",
      review: gameReviewFixture(null),
    });
    expect(screenReducer(withoutParty, { type: "backFromReview" })).toEqual({
      name: "stats",
      mode: "pvp",
      partyId: null,
    });
  });

  it("starts play with both return fields clear", () => {
    const started = screenReducer(
      screenReducer(initialScreenState, {
        type: "startLesson",
        game: gameFixture(),
        assists: DEFAULT_ASSISTS,
        articleId: "naked_single",
      }),
      { type: "startPlay", game: gameFixture(), assists: DEFAULT_ASSISTS },
    );
    expect(started).toMatchObject({
      name: "play",
      paused: false,
      analysisReturnReview: null,
      lessonReturn: null,
    });
  });

  it("starts analysis from the current review", () => {
    const current = gameReviewFixture("party-1");
    expect(
      screenReducer(initialScreenState, {
        type: "startAnalysis",
        game: gameFixture(),
        assists: DEFAULT_ASSISTS,
        review: current,
      }),
    ).toMatchObject({
      name: "play",
      paused: false,
      analysisReturnReview: current,
      lessonReturn: null,
    });
  });

  it("finishes analysis at the return review, or the games list when there is none", () => {
    const current = gameReviewFixture("party-1");
    const analyzing = screenReducer(initialScreenState, {
      type: "startAnalysis",
      game: gameFixture(),
      assists: DEFAULT_ASSISTS,
      review: current,
    });
    expect(screenReducer(analyzing, { type: "finishAnalysis" })).toEqual({
      name: "review",
      review: current,
    });
    const afterParty = screenReducer(initialScreenState, {
      type: "openPartyResults",
      partyId: "old",
    });
    const playing = screenReducer(afterParty, {
      type: "startPlay",
      game: gameFixture(),
      assists: DEFAULT_ASSISTS,
    });
    expect(screenReducer(playing, { type: "finishAnalysis" })).toEqual({
      name: "stats",
      mode: "pvp",
      partyId: null,
    });
  });

  it("returns from a lesson to its article, and rejects it from a plain game", () => {
    const learn = screenReducer(initialScreenState, { type: "openLearn" });
    const lesson = screenReducer(learn, startLesson());
    expect(screenReducer(lesson, { type: "backFromLesson" })).toEqual({
      name: "learn",
      articleId: "naked_single",
      openedFrom: { name: "home" },
    });
    const playing = screenReducer(initialScreenState, {
      type: "startPlay",
      game: gameFixture(),
      assists: DEFAULT_ASSISTS,
    });
    expect(() => screenReducer(playing, { type: "backFromLesson" })).toThrow(
      "backFromLesson is illegal on play",
    );
  });

  it("returns from a Guide page to Settings when Settings opened it", () => {
    const guide = screenReducer({ name: "settings" }, { type: "openGuide", rubricId: "assists" });
    expect(screenReducer(guide, { type: "backFromGuide" })).toEqual({ name: "settings" });
  });

  it("returns from a Guide page to the contents, and from the contents to Home", () => {
    const contents = screenReducer(initialScreenState, { type: "openGuide", rubricId: null });
    const page = screenReducer(contents, { type: "setGuideRubric", rubricId: "difficulty" });
    const backToContents = screenReducer(page, { type: "backFromGuide" });
    expect(backToContents).toEqual(contents);
    expect(screenReducer(backToContents, { type: "backFromGuide" })).toEqual({ name: "home" });
  });

  it("returns from Learning through a lesson to the Guide page that opened it", () => {
    const contents = screenReducer(initialScreenState, { type: "openGuide", rubricId: null });
    const difficulty = screenReducer(contents, { type: "setGuideRubric", rubricId: "difficulty" });
    const learn = screenReducer(difficulty, { type: "openLearn" });
    const article = screenReducer(learn, { type: "setLearnArticle", articleId: "naked_single" });
    const lesson = screenReducer(article, startLesson());
    const anotherPuzzle = screenReducer(lesson, startLesson());
    const afterLesson = screenReducer(anotherPuzzle, { type: "backFromLesson" });
    expect(afterLesson).toEqual(article);
    const list = screenReducer(afterLesson, { type: "setLearnArticle", articleId: null });
    expect(screenReducer(list, { type: "backFromLearn" })).toEqual(difficulty);
  });

  it("returns from Learning opened on Home to Home, and only from the list", () => {
    const learn = screenReducer(initialScreenState, { type: "openLearn" });
    expect(screenReducer(learn, { type: "backFromLearn" })).toEqual({ name: "home" });
    const article = screenReducer(learn, { type: "setLearnArticle", articleId: "naked_single" });
    expect(() => screenReducer(article, { type: "backFromLearn" })).toThrow(
      "backFromLearn is illegal on learn",
    );
  });

  it("returns a lesson started after Learning was left to a Learning opened on Home", () => {
    const lesson = screenReducer(initialScreenState, startLesson());
    expect(lesson).toMatchObject({
      name: "play",
      lessonReturn: { name: "learn", articleId: "naked_single", openedFrom: { name: "home" } },
    });
  });

  it("sets the paused flag on the same play payload", () => {
    const playing = screenReducer(initialScreenState, {
      type: "startPlay",
      game: gameFixture(),
      assists: DEFAULT_ASSISTS,
    });
    expect(screenReducer(playing, { type: "setPaused", paused: true })).toMatchObject({
      name: "play",
      paused: true,
      game: playing.name === "play" ? playing.game : gameFixture(),
    });
  });

  it("throws when setPaused or backFromReview runs from home", () => {
    expect(() => screenReducer(initialScreenState, { type: "setPaused", paused: true })).toThrow(
      "setPaused is illegal on home",
    );
    expect(() => screenReducer(initialScreenState, { type: "backFromReview" })).toThrow(
      "backFromReview is illegal on home",
    );
  });
});
