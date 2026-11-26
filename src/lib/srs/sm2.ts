import type { LearningStatus, ReviewSchedule } from "@/lib/types";

export type RecallQuality = 0 | 1 | 2 | 3 | 4 | 5;

const DAY_MS = 86_400_000;

export const initialSchedule = (now = new Date()): ReviewSchedule => ({
  repetitions: 0,
  intervalDays: 0,
  easeFactor: 2.5,
  dueAt: now.toISOString(),
});

/**
 * SM-2 scheduling. Grades below 3 reset the successful repetition chain,
 * while preserving an ease factor floor so a difficult item can recover.
 */
export function scheduleReview(
  previous: ReviewSchedule,
  quality: RecallQuality,
  now = new Date(),
): ReviewSchedule {
  const penalty = 5 - quality;
  const easeFactor = Math.max(
    1.3,
    previous.easeFactor + (0.1 - penalty * (0.08 + penalty * 0.02)),
  );

  let repetitions = previous.repetitions;
  let intervalDays: number;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = quality === 0 ? 0.04 : 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(previous.intervalDays * easeFactor));
  }

  return {
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    lastReviewedAt: now.toISOString(),
    dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
  };
}

export function statusForSchedule(
  schedule: ReviewSchedule,
  correctCount: number,
  accuracy: number,
): LearningStatus {
  if (schedule.repetitions >= 5 && correctCount >= 6 && accuracy >= 0.85) {
    return "mastered";
  }
  if (schedule.repetitions >= 3 && correctCount >= 4 && accuracy >= 0.7) {
    return "familiar";
  }
  if (correctCount > 0 || schedule.lastReviewedAt) return "learning";
  return "new";
}

export function isDue(schedule: ReviewSchedule, now = new Date()) {
  return new Date(schedule.dueAt).getTime() <= now.getTime();
}
