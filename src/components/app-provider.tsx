"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  db,
  loadPreferences,
  savePreferences,
} from "@/lib/db/client-db";
import { localDateKey } from "@/lib/progress/date";
import {
  initialSchedule,
  scheduleReview,
  statusForSchedule,
  type RecallQuality,
} from "@/lib/srs/sm2";
import {
  defaultPreferences,
  type LessonCompletion,
  type ProgressEvent,
  type UserPreferences,
  type UserVocabulary,
} from "@/lib/types";

interface AppContextValue {
  ready: boolean;
  preferences: UserPreferences;
  vocabulary: UserVocabulary[];
  completions: LessonCompletion[];
  events: ProgressEvent[];
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  introduceWords: (ids: string[]) => Promise<void>;
  reviewWord: (
    vocabularyId: string,
    quality: RecallQuality,
    correct: boolean,
  ) => Promise<void>;
  completeLesson: (
    lessonId: string,
    vocabularyIds: string[],
    accuracy: number,
    xp: number,
    metadata?: Pick<LessonCompletion, "objectivesMet" | "rolePlayScore">,
  ) => Promise<LessonCompletion>;
  toggleFavorite: (vocabularyId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [vocabulary, setVocabulary] = useState<UserVocabulary[]>([]);
  const [completions, setCompletions] = useState<LessonCompletion[]>([]);
  const [events, setEvents] = useState<ProgressEvent[]>([]);

  const refresh = useCallback(async () => {
    if (!db) return;
    const [storedPreferences, words, lessonCompletions, progressEvents] =
      await Promise.all([
        loadPreferences(),
        db.vocabulary.toArray(),
        db.completions.orderBy("completedAt").reverse().toArray(),
        db.events.orderBy("occurredAt").reverse().toArray(),
      ]);
    if (storedPreferences) setPreferences(storedPreferences);
    setVocabulary(words);
    setCompletions(lessonCompletions);
    setEvents(progressEvents);
    setReady(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = preferences.theme;
    root.classList.toggle(
      "dark",
      preferences.theme === "dark" ||
        (preferences.theme === "system" &&
          matchMedia("(prefers-color-scheme: dark)").matches),
    );
  }, [preferences.theme]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = {
        ...preferences,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setPreferences(next);
      await savePreferences(next);
    },
    [preferences],
  );

  const introduceWords = useCallback(
    async (ids: string[]) => {
      if (!db) return;
      const database = db;
      const now = new Date();
      const date = localDateKey(now, preferences.timezone);
      await database.transaction("rw", database.vocabulary, database.events, async () => {
        for (const vocabularyId of ids) {
          const existing = await database.vocabulary.get(vocabularyId);
          if (existing) continue;
          await database.vocabulary.put({
            vocabularyId,
            firstLearnedAt: now.toISOString(),
            reviewCount: 0,
            correctCount: 0,
            mistakeCount: 0,
            status: "new",
            favorite: false,
            schedule: initialSchedule(now),
          });
          await database.events.put({
            id: makeId(),
            type: "vocabulary_introduced",
            occurredAt: now.toISOString(),
            localDate: date,
            vocabularyId,
          });
        }
      });
      await refresh();
    },
    [preferences.timezone, refresh],
  );

  const reviewWord = useCallback(
    async (vocabularyId: string, quality: RecallQuality, correct: boolean) => {
      if (!db) return;
      const database = db;
      const now = new Date();
      const item = await database.vocabulary.get(vocabularyId);
      if (!item) return;
      const reviewCount = item.reviewCount + 1;
      const correctCount = item.correctCount + (correct ? 1 : 0);
      const mistakeCount = item.mistakeCount + (correct ? 0 : 1);
      const schedule = scheduleReview(item.schedule, quality, now);
      const status = statusForSchedule(
        schedule,
        correctCount,
        correctCount / reviewCount,
      );
      await database.transaction("rw", database.vocabulary, database.events, async () => {
        await database.vocabulary.put({
          ...item,
          reviewCount,
          correctCount,
          mistakeCount,
          schedule,
          status,
          lastReviewedAt: now.toISOString(),
        });
        await database.events.put({
          id: makeId(),
          type: "review",
          occurredAt: now.toISOString(),
          localDate: localDateKey(now, preferences.timezone),
          vocabularyId,
          quality,
          correct,
        });
      });
      await refresh();
    },
    [preferences.timezone, refresh],
  );

  const completeLesson = useCallback(
    async (
      lessonId: string,
      vocabularyIds: string[],
      accuracy: number,
      xp: number,
      metadata?: Pick<LessonCompletion, "objectivesMet" | "rolePlayScore">,
    ) => {
      if (!db) throw new Error("Local database is unavailable.");
      const database = db;
      await introduceWords(vocabularyIds);
      const now = new Date();
      const localDate = localDateKey(now, preferences.timezone);
      const existing = await database.completions
        .where("lessonId")
        .equals(lessonId)
        .filter((completion) => completion.localDate === localDate)
        .first();
      if (existing) return existing;
      const id = `${lessonId}:${localDate}`;
      const completion: LessonCompletion = {
        id,
        lessonId,
        completedAt: now.toISOString(),
        localDate,
        xp,
        accuracy,
        ...metadata,
      };
      await database.transaction("rw", database.completions, database.events, async () => {
        await database.completions.put(completion);
        await database.events.put({
          id: makeId(),
          type: "lesson_completed",
          occurredAt: completion.completedAt,
          localDate,
          lessonId,
          xp,
        });
      });
      await refresh();
      return completion;
    },
    [introduceWords, preferences.timezone, refresh],
  );

  const toggleFavorite = useCallback(
    async (vocabularyId: string) => {
      if (!db) return;
      const item = await db.vocabulary.get(vocabularyId);
      if (item) await db.vocabulary.put({ ...item, favorite: !item.favorite });
      await refresh();
    },
    [refresh],
  );

  const value = useMemo(
    () => ({
      ready,
      preferences,
      vocabulary,
      completions,
      events,
      updatePreferences,
      introduceWords,
      reviewWord,
      completeLesson,
      toggleFavorite,
      refresh,
    }),
    [
      ready,
      preferences,
      vocabulary,
      completions,
      events,
      updatePreferences,
      introduceWords,
      reviewWord,
      completeLesson,
      toggleFavorite,
      refresh,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
