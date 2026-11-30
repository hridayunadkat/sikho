import { describe, expect, it } from "vitest";
import { statSync } from "node:fs";
import { join } from "node:path";
import { curriculum, validateCurriculum } from ".";
import { requestedFlashcards } from "./flashcards";

describe("Gujarati curriculum", () => {
  it("contains 120 coherent lessons and at least 300 reusable items", () => {
    const result = validateCurriculum(curriculum);
    expect(result).toEqual({
      success: true,
      itemCount: curriculum.items.length,
      lessonCount: 120,
    });
    expect(curriculum.items.length).toBeGreaterThanOrEqual(300);
    expect(curriculum.lessons[0].id).toBe("lesson-01");
    expect(curriculum.lessons.at(-1)?.id).toBe("lesson-120");
  });

  it("progresses new lessons through dialogue and unit role-play", () => {
    const conversationLessons = curriculum.lessons.slice(20);
    expect(conversationLessons).toHaveLength(100);
    for (const lesson of conversationLessons) {
      expect(lesson.dialogue?.turns.length).toBeGreaterThanOrEqual(4);
      expect(lesson.objectives.length).toBeGreaterThan(0);
      expect(lesson.activities.length).toBeGreaterThanOrEqual(4);
    }
    for (const unit of curriculum.units.slice(-10)) {
      const finale = curriculum.lessons.find(
        (lesson) => lesson.id === unit.finalRolePlayLessonId,
      );
      expect(finale?.rolePlay).toBeTruthy();
    }
  });

  it("marks every unverified entry honestly", () => {
    for (const item of curriculum.items) {
      expect(item.reviewStatus).toBe("needs_native_review");
      expect(item.audio.available).toBe(true);
      expect(item.audio.kind).toBe("synthetic_neural");
      expect(item.source.license).toBeTruthy();
    }
  });

  it("includes every requested daily-life flashcard with stable unique ids", () => {
    expect(requestedFlashcards).toHaveLength(41);
    expect(new Set(requestedFlashcards.map((card) => card.id)).size).toBe(
      requestedFlashcards.length,
    );
    expect(requestedFlashcards.every((card) => card.needsNativeReview)).toBe(true);
  });

  it("ships non-empty word and example audio for every item", () => {
    for (const item of curriculum.items) {
      expect(item.audio.wordUrl).toBeTruthy();
      expect(item.audio.exampleUrl).toBeTruthy();
      for (const url of [item.audio.wordUrl, item.audio.exampleUrl]) {
        const file = join(process.cwd(), "public", url!);
        expect(statSync(file).size).toBeGreaterThan(1_000);
      }
    }
    for (const lesson of curriculum.lessons) {
      for (const turn of lesson.dialogue?.turns ?? []) {
        const file = join(process.cwd(), "public", turn.audioUrl);
        expect(statSync(file).size).toBeGreaterThan(1_000);
      }
    }
  });
});
