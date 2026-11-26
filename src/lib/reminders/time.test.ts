import { describe, expect, it } from "vitest";
import { isWithinReminderWindow, localReminderParts } from "./time";

describe("reminder timezone handling", () => {
  it("uses the user's local calendar day", () => {
    const instant = new Date("2026-07-04T03:30:00.000Z");
    expect(localReminderParts("America/New_York", instant)).toMatchObject({
      date: "2026-07-03",
      time: "23:30",
      day: 5,
    });
  });

  it("follows daylight-saving offsets through Intl", () => {
    const winter = localReminderParts(
      "America/New_York",
      new Date("2026-01-15T14:00:00.000Z"),
    );
    const summer = localReminderParts(
      "America/New_York",
      new Date("2026-07-15T13:00:00.000Z"),
    );
    expect(winter.time).toBe("09:00");
    expect(summer.time).toBe("09:00");
  });

  it("only accepts one five-minute cron window", () => {
    expect(isWithinReminderWindow("19:04", "19:00")).toBe(true);
    expect(isWithinReminderWindow("18:59", "19:00")).toBe(false);
    expect(isWithinReminderWindow("19:05", "19:00")).toBe(false);
  });
});
