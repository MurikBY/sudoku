import type { Game, GameReview, PartyAssists, PartyResults } from "@/api/types";

const ASSISTS_OFF: PartyAssists = {
  pencil: false,
  highlight_peers: false,
  highlight_same_digit: false,
  mistake_feedback: false,
  dim_completed_digits: false,
  unit_complete_animation: false,
  auto_clear_notes: false,
  sticky_digit: false,
};

export function gameFixture(patch: Partial<Game> = {}): Game {
  return {
    id: "game",
    difficulty: "easy",
    status: "in_progress",
    puzzle: "",
    current_grid: "",
    mistakes_count: 0,
    hints_count: 0,
    pencil_count: 0,
    notes: {},
    elapsed_seconds: 0,
    started_at: "",
    completed_at: null,
    party_id: null,
    assists: ASSISTS_OFF,
    share_code: "",
    is_analysis: false,
    analysis_source_game_id: null,
    is_lesson: false,
    lesson_technique: null,
    lesson_position_id: null,
    lesson_role: null,
    lesson_has_practice: null,
    lesson_objective_met: null,
    lesson_step: null,
    lesson_notes_issue: null,
    conflict_indices: [],
    wrong_digit_indices: [],
    undo_count: 0,
    completion: null,
    ...patch,
  };
}

export function gameReviewFixture(partyId: string | null): GameReview {
  return {
    id: "review",
    share_code: "",
    difficulty: "easy",
    status: "completed",
    puzzle: "",
    solution: "",
    started_at: "",
    completed_at: null,
    elapsed_seconds: 0,
    mistakes_count: 0,
    hints_count: 0,
    pencil_count: 0,
    party_id: partyId,
    is_party: partyId !== null,
    display_name: "",
    assists: ASSISTS_OFF,
    events: [],
    replay_available: false,
    play_from_here_available: false,
  };
}

export function partyResultsFixture(id: string): PartyResults {
  return {
    id,
    code: "ABCD",
    difficulty: "easy",
    assists: ASSISTS_OFF,
    players: [],
    started_at: "2026-12-16T10:00:00Z",
  };
}

export function deferred<T = void>() {
  let resolveGate: (value: T) => void = () => {};
  let rejectGate: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((resolve, reject) => {
    resolveGate = resolve;
    rejectGate = reject;
  });
  return {
    promise,
    resolve: (value: T) => resolveGate(value),
    reject: (reason: unknown) => rejectGate(reason),
  };
}
