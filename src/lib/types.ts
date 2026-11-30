export type DisplayPreference =
  | "gujarati-and-phonetic"
  | "phonetic-first"
  | "gujarati-only";

export type LearningStatus = "new" | "learning" | "familiar" | "mastered";

export interface Flashcard {
  id: string;
  gujarati: string;
  transliteration: string;
  english: string;
  createdAt: string;
}

export interface FlashcardProgress {
  status?: "learning" | "known";
  starred: boolean;
  updatedAt: string;
}

export interface UserPreferences {
  updatedAt: string;
  name: string;
  level: "beginner" | "some-gujarati";
  goal: "family" | "speaking" | "travel" | "reading";
  dailyMinutes: 5 | 10 | 15;
  reminderTime: string;
  timezone: string;
  reminderDays: number[];
  displayPreference: DisplayPreference;
  showGujarati: boolean;
  showTransliteration: boolean;
  showPronunciation: boolean;
  autoPlayAudio: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
  skipReminderWhenComplete: boolean;
  appBadgeEnabled: boolean;
  theme: "light" | "dark" | "system";
  reducedMotion: boolean;
  onboarded: boolean;
  customFlashcards: Flashcard[];
  flashcardProgress: Record<string, FlashcardProgress>;
}

export interface ReviewSchedule {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: string;
  lastReviewedAt?: string;
}

export interface UserVocabulary {
  vocabularyId: string;
  firstLearnedAt: string;
  lastReviewedAt?: string;
  reviewCount: number;
  correctCount: number;
  mistakeCount: number;
  status: LearningStatus;
  favorite: boolean;
  schedule: ReviewSchedule;
}

export interface ProgressEvent {
  id: string;
  type: "vocabulary_introduced" | "review" | "lesson_completed";
  occurredAt: string;
  localDate: string;
  vocabularyId?: string;
  lessonId?: string;
  correct?: boolean;
  quality?: number;
  xp?: number;
}

export interface LessonCompletion {
  id: string;
  lessonId: string;
  completedAt: string;
  localDate: string;
  xp: number;
  accuracy: number;
  objectivesMet?: string[];
  rolePlayScore?: number;
}

export const defaultPreferences = (): UserPreferences => ({
  updatedAt: "1970-01-01T00:00:00.000Z",
  name: "",
  level: "beginner",
  goal: "family",
  dailyMinutes: 5,
  reminderTime: "19:00",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  reminderDays: [0, 1, 2, 3, 4, 5, 6],
  displayPreference: "phonetic-first",
  showGujarati: false,
  showTransliteration: true,
  showPronunciation: true,
  autoPlayAudio: false,
  pushEnabled: false,
  emailEnabled: false,
  skipReminderWhenComplete: true,
  appBadgeEnabled: true,
  theme: "system",
  reducedMotion: false,
  onboarded: false,
  customFlashcards: [],
  flashcardProgress: {},
});
