import { describe, expect, it } from "vitest";
import { initialSchedule, scheduleReview, statusForSchedule } from "./sm2";

describe("SM-2 scheduler", () => {
  const now = new Date("2026-01-01T12:00:00.000Z");

  it("increases intervals after successful recall", () => {
    const first = scheduleReview(initialSchedule(now), 4, now);
    const second = scheduleReview(first, 4, new Date("2026-01-02T12:00:00.000Z"));
    const third = scheduleReview(second, 5, new Date("2026-01-08T12:00:00.000Z"));
    expect(first.intervalDays).toBe(1);
    expect(second.intervalDays).toBe(6);
    expect(third.intervalDays).toBeGreaterThan(6);
  });

  it("brings a missed word back quickly", () => {
    const learned = {
      ...initialSchedule(now),
      repetitions: 4,
      intervalDays: 20,
      easeFactor: 2.4,
    };
    const missed = scheduleReview(learned, 0, now);
    expect(missed.repetitions).toBe(0);
    expect(missed.intervalDays).toBeLessThan(1);
  });

  it("requires repeated success before mastery", () => {
    const schedule = { ...initialSchedule(now), repetitions: 5, lastReviewedAt: now.toISOString() };
    expect(statusForSchedule(schedule, 1, 1)).not.toBe("mastered");
    expect(statusForSchedule(schedule, 6, 0.9)).toBe("mastered");
  });
});
