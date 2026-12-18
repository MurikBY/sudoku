import { describe, expect, it } from "vitest";

import { formatByNickname } from "@/lib/format/formatByNickname";

describe("formatByNickname", () => {
  it("names the solver by an @handle in the interface language", () => {
    expect(formatByNickname("anna", "en")).toBe("Game by @anna");
    expect(formatByNickname("@anna", "be")).toBe("Гульня @anna");
  });

  it("names a player without a Telegram name by the dictionary word, without @", () => {
    expect(formatByNickname("Player", "en")).toBe("Game by Player");
    expect(formatByNickname(" Player ", "uk")).toBe("Гра Гравець");
  });

  it("rejects an empty name", () => {
    expect(() => formatByNickname("  ", "en")).toThrow("display name is empty");
  });
});
