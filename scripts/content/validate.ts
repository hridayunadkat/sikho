// @ts-expect-error TS5097: Node's built-in TypeScript runner needs extensions.
import { curriculum } from "../../src/content/curriculum.ts";
// @ts-expect-error TS5097: Node's built-in TypeScript runner needs extensions.
import { validateCurriculum } from "../../src/content/validate.ts";

const result = validateCurriculum(curriculum);

if (!result.success) {
  console.error("Curriculum validation failed:");
  for (const error of result.errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Curriculum valid: ${result.itemCount} items across ${result.lessonCount} lessons.`,
  );
}
