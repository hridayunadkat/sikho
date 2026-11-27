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

export const difficultySchema = z.enum([
  "beginner_1",
  "beginner_2",
  "intermediate_1",
  "intermediate_2",
]);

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

export const activityKindSchema = z.enum([
  "meaning",
  "reverse",
  "listen",
  "arrange",
  "typing",
  "dialogue_response",
  "roleplay_choice",
]);

export const activitySchema = z.object({
  id: z.string().regex(/^activity-[a-z0-9-]+$/),
  kind: activityKindSchema,
  itemId: vocabularyItemSchema.shape.id.optional(),
  prompt: z.string().min(1),
  answer: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(6).optional(),
});

export const dialogueTurnSchema = z.object({
  id: z.string().regex(/^turn-[a-z0-9-]+$/),
  speaker: z.enum(["partner", "learner"]),
  gujarati: z.string().min(1),
  transliteration: z.string().min(1),
  english: z.string().min(1),
  audioUrl: z.string().startsWith("/audio/"),
  acceptedRomanVariants: z
    .array(z.string().min(1).regex(/^[A-Za-z' -]+$/))
    .default([]),
});

export const dialogueSchema = z.object({
  id: z.string().regex(/^dialogue-[a-z0-9-]+$/),
  setting: z.string().min(1),
  turns: z.array(dialogueTurnSchema).min(4).max(8),
});

export const rolePlaySchema = z.object({
  id: z.string().regex(/^roleplay-[a-z0-9-]+$/),
  setting: z.string().min(1),
  learnerRole: z.string().min(1),
  partnerRole: z.string().min(1),
  goals: z.array(z.string().min(1)).min(2).max(5),
  prompt: z.string().min(1),
  choices: z
    .array(
      z.object({
        gujarati: z.string().min(1),
        transliteration: z.string().min(1),
        english: z.string().min(1),
        correct: z.boolean(),
        feedback: z.string().min(1),
      }),
    )
    .min(2)
    .max(4),
});

export const lessonSchema = z.object({
  id: z.string().regex(/^lesson-\d{2,3}$/),
  order: z.number().int().positive(),
  unitId: z.string().regex(/^unit-[a-z0-9-]+$/),
  unit: z.string().min(1),
  category: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  difficulty: difficultySchema,
  objectives: z.array(z.string().min(1)).min(1).max(4),
  prerequisiteLessonIds: z.array(z.string().regex(/^lesson-\d{2,3}$/)).max(3),
  itemIds: z.array(vocabularyItemSchema.shape.id).min(2).max(8),
  reviewItemIds: z.array(vocabularyItemSchema.shape.id).max(8),
  activities: z.array(activitySchema).min(3),
  dialogue: dialogueSchema.nullable(),
  rolePlay: rolePlaySchema.nullable(),
  reviewStatus: z.literal("needs_native_review"),
});

export const unitSchema = z.object({
  id: z.string().regex(/^unit-[a-z0-9-]+$/),
  order: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  outcome: z.string().min(1),
  lessonIds: z.array(lessonSchema.shape.id).min(1),
  finalRolePlayLessonId: lessonSchema.shape.id.nullable(),
});

export const curriculumSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  locale: z.literal("gu-IN"),
  transliterationStandard: z.literal("ISO 15919-style"),
  units: z.array(unitSchema).min(1),
  lessons: z.array(lessonSchema).length(120),
  items: z.array(vocabularyItemSchema).min(300),
});

export type VocabularyItem = z.infer<typeof vocabularyItemSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Dialogue = z.infer<typeof dialogueSchema>;
export type DialogueTurn = z.infer<typeof dialogueTurnSchema>;
export type RolePlay = z.infer<typeof rolePlaySchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type Curriculum = z.infer<typeof curriculumSchema>;
