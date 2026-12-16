import { describe, expect, it } from "vitest";

import { boardReducer, initialBoardState, type BoardState } from "@/hooks/boardState";
import { gameFixture } from "@/test/fixtures";

function withSelection(state: BoardState, selectedIndex: number): BoardState {
  return { ...state, selectedIndex };
}

describe("boardReducer", () => {
  it("ignores select when the game is not in progress", () => {
    const state = withSelection(initialBoardState(gameFixture({ status: "completed" })), 4);
    expect(boardReducer(state, { type: "select", index: 1 }).selectedIndex).toBe(4);
  });

  it("clears the index when select is null during play", () => {
    const state = withSelection(initialBoardState(gameFixture()), 4);
    expect(boardReducer(state, { type: "select", index: null }).selectedIndex).toBeNull();
  });

  it("clears the selection and both index sets", () => {
    const state: BoardState = {
      ...withSelection(initialBoardState(gameFixture()), 4),
      conflictIndices: new Set([1]),
      wrongDigitIndices: new Set([2]),
    };
    const cleared = boardReducer(state, { type: "clearSelection" });
    expect(cleared.selectedIndex).toBeNull();
    expect(cleared.conflictIndices).toEqual(new Set());
    expect(cleared.wrongDigitIndices).toEqual(new Set());
  });

  it("toggles pencil mode", () => {
    const state = initialBoardState(gameFixture());
    expect(boardReducer(state, { type: "togglePencil" }).isPencilMode).toBe(true);
    expect(
      boardReducer({ ...state, isPencilMode: true }, { type: "togglePencil" }).isPencilMode,
    ).toBe(false);
  });

  it("replaces the game and both index sets", () => {
    const next = gameFixture({ conflict_indices: [1, 2], wrong_digit_indices: [3] });
    const replaced = boardReducer(initialBoardState(gameFixture({ conflict_indices: [8] })), {
      type: "replaceGame",
      game: next,
    });
    expect(replaced.game).toBe(next);
    expect(replaced.conflictIndices).toEqual(new Set([1, 2]));
    expect(replaced.wrongDigitIndices).toEqual(new Set([3]));
  });
});
