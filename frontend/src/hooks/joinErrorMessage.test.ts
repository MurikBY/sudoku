import { describe, expect, it } from "vitest";

import { joinErrorMessage } from "@/hooks/joinErrorMessage";
import { apiErrorFromStatus } from "@/lib/api/apiError";

describe("joinErrorMessage", () => {
  it("names a full party and a party that is no longer waiting", () => {
    expect(joinErrorMessage(apiErrorFromStatus(409, "party_full", "party is full: party-id"))).toBe(
      "join.full",
    );
    expect(
      joinErrorMessage(
        apiErrorFromStatus(409, "party_not_waiting", "party has already started: party-id"),
      ),
    ).toBe("join.started");
    expect(
      joinErrorMessage(
        apiErrorFromStatus(409, "party_not_waiting", "party was cancelled: party-id"),
      ),
    ).toBe("join.cancelled");
  });

  it("reads an unknown code or conflict as an invalid code and a play lock as no message", () => {
    expect(
      joinErrorMessage(apiErrorFromStatus(404, "party_not_found", "party not found: ABCD")),
    ).toBe("join.invalid");
    expect(
      joinErrorMessage(
        apiErrorFromStatus(409, "play_locked", "Another device is playing on this account."),
      ),
    ).toBeNull();
    expect(joinErrorMessage(apiErrorFromStatus(409, "party_not_waiting", "something else"))).toBe(
      "join.invalid",
    );
  });

  it("names any other failure by its kind", () => {
    expect(joinErrorMessage(apiErrorFromStatus(503, null, "busy"))).toBe("err.pool");
  });
});
