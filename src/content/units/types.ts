import type { Lesson } from "../schema";

export type PhraseSeed = {
  gujarati: string;
  transliteration: string;
  pronunciation: string;
  english: string;
  variants: string[];
};

export type ConversationLessonSeed = {
  slug: string;
  title: string;
  description: string;
  objective: string;
  setting: string;
  phrases: [PhraseSeed, PhraseSeed];
};

export type ConversationUnitSeed = {
  id: string;
  title: string;
  description: string;
  outcome: string;
  difficulty: Lesson["difficulty"];
  partnerOpening: PhraseSeed;
  partnerResponse: PhraseSeed;
  lessons: [
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
    ConversationLessonSeed,
  ];
};
