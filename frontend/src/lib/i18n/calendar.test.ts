import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { formatGameStartedAt, formatHomeDate } from "@/lib/i18n/calendar";

// Node reads TZ again when it changes, so the dates below are Kyiv local time.
const originalTimeZone = process.env.TZ;

beforeAll(() => {
  process.env.TZ = "Europe/Kyiv";
  expect(new Date("2026-12-16T22:00:00Z").getTimezoneOffset()).toBe(-120);
});

// Assigning undefined to an environment variable stores the string "undefined".
afterAll(() => {
  if (originalTimeZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimeZone;
  }
});

describe("formatHomeDate", () => {
  it("takes the local date on both sides of local midnight", () => {
    expect(formatHomeDate(new Date("2026-12-16T21:59:59Z"), "en")).toBe(
      "Wednesday, December 16, 2026",
    );
    expect(formatHomeDate(new Date("2026-12-16T22:00:00Z"), "en")).toBe(
      "Thursday, December 17, 2026",
    );
  });

  it("names January and Sunday, the first rows of the tables", () => {
    const sunday = new Date(2026, 0, 4);
    expect(formatHomeDate(sunday, "en")).toBe("Sunday, January 4, 2026");
    expect(formatHomeDate(sunday, "be")).toBe("Нядзеля, 4 студзеня 2026");
    expect(formatHomeDate(sunday, "uk")).toBe("Неділя, 4 січня 2026");
  });

  it("names December and Saturday, the last rows of the tables", () => {
    const saturday = new Date(2026, 11, 19);
    expect(formatHomeDate(saturday, "en")).toBe("Saturday, December 19, 2026");
    expect(formatHomeDate(saturday, "be")).toBe("Субота, 19 снежня 2026");
    expect(formatHomeDate(saturday, "uk")).toBe("Субота, 19 грудня 2026");
  });
});

describe("formatGameStartedAt", () => {
  it("writes the local date and a 24-hour time in each language", () => {
    expect(formatGameStartedAt("2026-12-17T19:48:00Z", "en")).toBe("Dec 17, 2026 at 21:48");
    expect(formatGameStartedAt("2026-12-17T19:48:00Z", "be")).toBe("17 снеж. 2026, 21:48");
    expect(formatGameStartedAt("2026-12-17T19:48:00Z", "uk")).toBe("17 груд. 2026, 21:48");
    expect(formatGameStartedAt("2026-01-04T07:05:00Z", "en")).toBe("Jan 4, 2026 at 09:05");
    expect(formatGameStartedAt("2026-01-04T07:05:00Z", "be")).toBe("4 студз. 2026, 09:05");
    expect(formatGameStartedAt("2026-01-04T07:05:00Z", "uk")).toBe("4 січ. 2026, 09:05");
  });

  it("moves to the next day at local midnight, not UTC midnight", () => {
    expect(formatGameStartedAt("2026-12-16T21:59:59Z", "en")).toBe("Dec 16, 2026 at 23:59");
    expect(formatGameStartedAt("2026-12-16T22:00:00Z", "en")).toBe("Dec 17, 2026 at 00:00");
  });

  it("follows the clock change to summer time", () => {
    expect(formatGameStartedAt("2026-03-29T00:30:00Z", "en")).toBe("Mar 29, 2026 at 02:30");
    expect(formatGameStartedAt("2026-03-29T01:30:00Z", "en")).toBe("Mar 29, 2026 at 04:30");
  });

  it("rejects a start time it cannot read", () => {
    expect(() => formatGameStartedAt("not a date", "en")).toThrow("invalid game started_at");
  });
});
