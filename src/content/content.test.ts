import { describe, expect, it } from "vitest";
import { statSync } from "node:fs";
import { join } from "node:path";
import { curriculum, validateCurriculum } from ".";

describe("Gujarati curriculum", () => {
  it("contains 20 coherent lessons and at least 100 unique items", () => {
    const result = validateCurriculum(curriculum);
    expect(result).toEqual({
      success: true,
      itemCount: curriculum.items.length,
      lessonCount: 20,
    });
    expect(curriculum.items.length).toBeGreaterThanOrEqual(100);
  });

  it("marks every unverified entry honestly", () => {
    for (const item of curriculum.items) {
      expect(item.reviewStatus).toBe("needs_native_review");
      expect(item.audio.available).toBe(true);
      expect(item.audio.kind).toBe("synthetic_neural");
      expect(item.source.license).toBeTruthy();
    }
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
  });
});
