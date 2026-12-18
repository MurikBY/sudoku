import { describe, expect, it } from "vitest";

import { formatOptionalAverage } from "@/lib/format/statsDisplay";

describe("formatOptionalAverage", () => {
  it("writes a fraction with a comma in BY and UA and a point in EN", () => {
    expect(formatOptionalAverage(1.2, "be")).toBe("1,2");
    expect(formatOptionalAverage(1.2, "uk")).toBe("1,2");
    expect(formatOptionalAverage(1.2, "en")).toBe("1.2");
  });

  it("keeps the earlier rules: whole numbers as they are, above five rounded", () => {
    expect(formatOptionalAverage(1, "be")).toBe("1");
    expect(formatOptionalAverage(5, "en")).toBe("5");
    expect(formatOptionalAverage(7.6, "be")).toBe("8");
  });

  it("writes a missing average as a dash", () => {
    expect(formatOptionalAverage(null, "uk")).toBe("–");
  });
});
