// Node's built-in TypeScript runner requires the extension; the app bundler also
// supports it. TypeScript's project setting intentionally remains unchanged.
// @ts-expect-error TS5097: required for direct Node execution of the validator.
import { curriculumSchema, type Curriculum } from "./schema.ts";

export type ContentValidationResult =
  | { success: true; itemCount: number; lessonCount: number }
  | { success: false; errors: string[] };

export function validateCurriculum(
  input: unknown,
  minimumItems = 100,
): ContentValidationResult {
  const parsed = curriculumSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "curriculum"}: ${issue.message}`,
      ),
    };
  }

  const curriculum: Curriculum = parsed.data;
  const errors: string[] = [];
  const itemIds = curriculum.items.map((item) => item.id);
  const lessonIds = curriculum.lessons.map((lesson) => lesson.id);
  const unitIds = curriculum.units.map((unit) => unit.id);
  const knownItems = new Set(itemIds);
  const knownLessons = new Set(lessonIds);
  const knownUnits = new Set(unitIds);
  const referencedItems = new Set<string>();
  const lessonsInUnits = new Set<string>();

  if (curriculum.items.length < minimumItems) {
    errors.push(
      `Expected at least ${minimumItems} items; found ${curriculum.items.length}.`,
    );
  }

  for (const duplicate of findDuplicates(itemIds)) {
    errors.push(`Duplicate item ID: ${duplicate}.`);
  }
  for (const duplicate of findDuplicates(lessonIds)) {
    errors.push(`Duplicate lesson ID: ${duplicate}.`);
  }
  for (const duplicate of findDuplicates(unitIds)) {
    errors.push(`Duplicate unit ID: ${duplicate}.`);
  }

  curriculum.lessons.forEach((lesson, index) => {
    if (lesson.order !== index + 1) {
      errors.push(
        `${lesson.id} has order ${lesson.order}; expected ${index + 1}.`,
      );
    }
    if (!knownUnits.has(lesson.unitId)) {
      errors.push(`${lesson.id} references missing unit ${lesson.unitId}.`);
    }
    for (const prerequisiteId of lesson.prerequisiteLessonIds) {
      const prerequisiteIndex = lessonIds.indexOf(prerequisiteId);
      if (!knownLessons.has(prerequisiteId)) {
        errors.push(`${lesson.id} references missing prerequisite ${prerequisiteId}.`);
      } else if (prerequisiteIndex >= index) {
        errors.push(`${lesson.id} has a prerequisite that does not come earlier.`);
      }
    }
    for (const itemId of [...lesson.itemIds, ...lesson.reviewItemIds]) {
      if (!knownItems.has(itemId)) {
        errors.push(`${lesson.id} references missing item ${itemId}.`);
      }
      referencedItems.add(itemId);
    }
    for (const activity of lesson.activities) {
      if (activity.itemId && !knownItems.has(activity.itemId)) {
        errors.push(`${activity.id} references missing item ${activity.itemId}.`);
      }
    }
    if (
      lesson.dialogue &&
      !lesson.dialogue.turns.some((turn) => turn.speaker === "learner")
    ) {
      errors.push(`${lesson.dialogue.id} has no learner turn.`);
    }
  });

  curriculum.units.forEach((unit, index) => {
    if (unit.order !== index + 1) {
      errors.push(`${unit.id} has order ${unit.order}; expected ${index + 1}.`);
    }
    for (const lessonId of unit.lessonIds) {
      if (!knownLessons.has(lessonId)) {
        errors.push(`${unit.id} references missing lesson ${lessonId}.`);
      }
      if (lessonsInUnits.has(lessonId)) {
        errors.push(`${lessonId} is assigned to more than one unit.`);
      }
      lessonsInUnits.add(lessonId);
      const lesson = curriculum.lessons.find((entry) => entry.id === lessonId);
      if (lesson && lesson.unitId !== unit.id) {
        errors.push(`${lessonId} does not belong to ${unit.id}.`);
      }
    }
    if (
      unit.finalRolePlayLessonId &&
      !unit.lessonIds.includes(unit.finalRolePlayLessonId)
    ) {
      errors.push(`${unit.id} has a final role-play outside the unit.`);
    }
  });

  for (const lessonId of lessonIds) {
    if (!lessonsInUnits.has(lessonId)) {
      errors.push(`${lessonId} is not assigned to a unit.`);
    }
  }

  for (const item of curriculum.items) {
    if (!referencedItems.has(item.id)) {
      errors.push(`${item.id} is not referenced by a lesson.`);
    }
    if (!item.source.name || !item.source.url || !item.source.license) {
      errors.push(`${item.id} is missing required provenance.`);
    }
  }

  return errors.length > 0
    ? { success: false, errors }
    : {
        success: true,
        itemCount: curriculum.items.length,
        lessonCount: curriculum.lessons.length,
      };
}

function findDuplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}
