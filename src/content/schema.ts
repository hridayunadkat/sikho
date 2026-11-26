import { z } from "zod";

export const partOfSpeechSchema = z.enum([
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "number",
  "question",
  "greeting",
  "polite_expression",
  "phrase",
]);

export const difficultySchema = z.enum(["beginner_1", "beginner_2"]);

export const sourceSchema = z.object({
  name: z.string().min(1),
  url: z.url(),
  license: z.string().min(1),
  note: z.string().min(1),
});

export const audioSchema = z.discriminatedUnion("available", [
  z.object({
    available: z.literal(false),
    kind: z.literal("none"),
    wordUrl: z.null(),
    exampleUrl: z.null(),
    note: z.string().min(1),
  }),
  z.object({
    available: z.literal(true),
    kind: z.literal("synthetic_neural"),
    wordUrl: z.string().startsWith("/audio/"),
    exampleUrl: z.string().startsWith("/audio/"),
    note: z.string().min(1),
  }),
]);

export const vocabularyItemSchema = z.object({
  id: z.string().regex(/^gu-[a-z0-9-]+$/),
  gujarati: z.string().min(1),
  transliteration: z.string().min(1),
  pronunciation: z.string().min(1),
  english: z.string().min(1),
  partOfSpeech: partOfSpeechSchema,
  exampleGujarati: z.string().min(1),
  exampleTransliteration: z.string().min(1),
  exampleEnglish: z.string().min(1),
  unit: z.string().min(1),
  category: z.string().min(1),
  difficulty: difficultySchema,
  acceptedRomanVariants: z
    .array(z.string().min(1).regex(/^[A-Za-z' -]+$/))
    .min(1),
  source: sourceSchema,
  audio: audioSchema,
  reviewStatus: z.literal("needs_native_review"),
});

export const lessonSchema = z.object({
  id: z.string().regex(/^lesson-\d{2}$/),
  order: z.number().int().positive(),
  unit: z.string().min(1),
  category: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  difficulty: difficultySchema,
  itemIds: z.array(vocabularyItemSchema.shape.id).min(5).max(8),
});

export const curriculumSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  locale: z.literal("gu-IN"),
  transliterationStandard: z.literal("ISO 15919-style"),
  lessons: z.array(lessonSchema).length(20),
  items: z.array(vocabularyItemSchema).min(100),
});

export type VocabularyItem = z.infer<typeof vocabularyItemSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Curriculum = z.infer<typeof curriculumSchema>;
