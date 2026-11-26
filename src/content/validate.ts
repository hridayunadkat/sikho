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
  const knownItems = new Set(itemIds);
  const referencedItems = new Set<string>();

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

  curriculum.lessons.forEach((lesson, index) => {
    if (lesson.order !== index + 1) {
      errors.push(
        `${lesson.id} has order ${lesson.order}; expected ${index + 1}.`,
      );
    }
    for (const itemId of lesson.itemIds) {
      if (!knownItems.has(itemId)) {
        errors.push(`${lesson.id} references missing item ${itemId}.`);
      }
      if (referencedItems.has(itemId)) {
        errors.push(`${itemId} is referenced by more than one lesson.`);
      }
      referencedItems.add(itemId);
    }
  });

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
