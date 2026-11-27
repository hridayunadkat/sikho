import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
// Node's TypeScript runner requires the extension.
// @ts-expect-error TS5097: direct Node execution uses explicit .ts imports.
import { curriculum } from "../../src/content/curriculum.ts";

const execFileAsync = promisify(execFile);
const outputDirectory = new URL("../../public/audio/", import.meta.url);
const inputPath = new URL("../../.audio-input.json", import.meta.url);
const generatorPath = new URL("./generate-neural-audio.py", import.meta.url);

await mkdir(outputDirectory, { recursive: true });
await writeFile(
  inputPath,
  JSON.stringify(
    {
      assets: [
        ...curriculum.items.flatMap((item) => [
          {
            filename: `${item.id}-word.mp3`,
            text: item.gujarati,
            voice: "female",
          },
          {
            filename: `${item.id}-example.mp3`,
            text: item.exampleGujarati,
            voice: "female",
          },
        ]),
        ...curriculum.lessons.flatMap((lesson) =>
          (lesson.dialogue?.turns ?? []).map((turn) => ({
            filename: turn.audioUrl.replace("/audio/", ""),
            text: turn.gujarati,
            voice: turn.speaker === "partner" ? "male" : "female",
          })),
        ),
      ],
    },
  ),
);

try {
  const { stdout, stderr } = await execFileAsync(
    process.env.PYTHON ?? "python3",
    [
      generatorPath.pathname,
      inputPath.pathname,
      outputDirectory.pathname,
    ],
    { maxBuffer: 1024 * 1024 },
  );
  process.stdout.write(stdout);
  process.stderr.write(stderr);
} finally {
  await rm(inputPath, { force: true });
}
