"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  adoptGuestData,
  db,
  loadPreferences,
  savePreferences,
} from "@/lib/db/client-db";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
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
import { createClient } from "@/lib/supabase/client";

interface AppContextValue {
  ready: boolean;
  ownerId: string | null;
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

const makeId = () => {
  const webCrypto = globalThis.crypto as Crypto | undefined;
  if (typeof webCrypto?.randomUUID === "function") {
    return webCrypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (webCrypto) {
    webCrypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const [ready, setReady] = useState(false);
  const [ownerId, setOwnerId] = useState<string | null>(
    supabaseConfigured ? null : "guest",
  );
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [vocabulary, setVocabulary] = useState<UserVocabulary[]>([]);
  const [completions, setCompletions] = useState<LessonCompletion[]>([]);
  const [events, setEvents] = useState<ProgressEvent[]>([]);
  const preferencesRef = useRef(preferences);
  const ownerIdRef = useRef(ownerId);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createClient();
    let active = true;
    const switchOwner = async (session: Session | null) => {
      const nextOwnerId = session?.user.id ? `user:${session.user.id}` : "guest";
      if (ownerIdRef.current === nextOwnerId) return;
      ownerIdRef.current = nextOwnerId;
      try {
        if (nextOwnerId !== "guest") await adoptGuestData(nextOwnerId);
      } catch (error) {
        ownerIdRef.current = null;
        console.error("Could not switch local learning account", error);
        return;
      }
      if (!active) return;
      const blankPreferences = defaultPreferences();
      preferencesRef.current = blankPreferences;
      setReady(false);
      setPreferences(blankPreferences);
      setVocabulary([]);
      setCompletions([]);
      setEvents([]);
      setOwnerId(nextOwnerId);
    };
    void supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      void switchOwner(data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        void switchOwner(session);
      },
    );
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const refresh = useCallback(async () => {
    if (!db || !ownerId) return;
    const [storedPreferences, words, lessonCompletions, progressEvents] =
      await Promise.all([
        loadPreferences(ownerId),
        db.accountVocabulary.where("ownerId").equals(ownerId).toArray(),
        db.accountCompletions.where("ownerId").equals(ownerId).toArray(),
        db.accountEvents.where("ownerId").equals(ownerId).toArray(),
      ]);
    const nextPreferences = storedPreferences
      ? {
          ...defaultPreferences(),
          ...storedPreferences,
          customFlashcards: storedPreferences.customFlashcards ?? [],
        }
      : defaultPreferences();
    preferencesRef.current = nextPreferences;
    setPreferences(nextPreferences);
    setVocabulary(words);
    setCompletions(
      lessonCompletions.sort((left, right) =>
        right.completedAt.localeCompare(left.completedAt),
      ),
    );
    setEvents(
      progressEvents.sort((left, right) =>
        right.occurredAt.localeCompare(left.occurredAt),
      ),
    );
    setReady(true);
  }, [ownerId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    const root = document.documentElement;
    const colorScheme = matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      root.dataset.theme = preferences.theme;
      root.classList.toggle(
        "dark",
        preferences.theme === "dark" ||
          (preferences.theme === "system" && colorScheme.matches),
      );
    };
    applyTheme();
    if (preferences.theme !== "system") return;
    colorScheme.addEventListener("change", applyTheme);
    return () => colorScheme.removeEventListener("change", applyTheme);
  }, [preferences.theme]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = {
        ...preferencesRef.current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      preferencesRef.current = next;
      setPreferences(next);
      if (ownerId) await savePreferences(next, ownerId);
    },
    [ownerId],
  );

  const introduceWords = useCallback(
    async (ids: string[]) => {
      if (!db || !ownerId) return;
      const database = db;
      const now = new Date();
      const date = localDateKey(now, preferences.timezone);
      await database.transaction("rw", database.accountVocabulary, database.accountEvents, async () => {
        for (const vocabularyId of ids) {
          const existing = await database.accountVocabulary.get([
            ownerId,
            vocabularyId,
          ]);
          if (existing) continue;
          await database.accountVocabulary.put({
            ownerId,
            vocabularyId,
            firstLearnedAt: now.toISOString(),
            reviewCount: 0,
            correctCount: 0,
            mistakeCount: 0,
            status: "new",
            favorite: false,
            schedule: initialSchedule(now),
          });
          await database.accountEvents.put({
            ownerId,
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
    [ownerId, preferences.timezone, refresh],
  );

  const reviewWord = useCallback(
    async (vocabularyId: string, quality: RecallQuality, correct: boolean) => {
      if (!db || !ownerId) return;
      const database = db;
      const now = new Date();
      const item = await database.accountVocabulary.get([ownerId, vocabularyId]);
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
      await database.transaction("rw", database.accountVocabulary, database.accountEvents, async () => {
        await database.accountVocabulary.put({
          ...item,
          reviewCount,
          correctCount,
          mistakeCount,
          schedule,
          status,
          lastReviewedAt: now.toISOString(),
        });
        await database.accountEvents.put({
          ownerId,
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
    [ownerId, preferences.timezone, refresh],
  );

  const completeLesson = useCallback(
    async (
      lessonId: string,
      vocabularyIds: string[],
      accuracy: number,
      xp: number,
      metadata?: Pick<LessonCompletion, "objectivesMet" | "rolePlayScore">,
    ) => {
      if (!db || !ownerId) throw new Error("Local database is unavailable.");
      const database = db;
      await introduceWords(vocabularyIds);
      const now = new Date();
      const localDate = localDateKey(now, preferences.timezone);
      const existing = await database.accountCompletions
        .where("ownerId")
        .equals(ownerId)
        .and((completion) => completion.lessonId === lessonId)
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
      await database.transaction("rw", database.accountCompletions, database.accountEvents, async () => {
        await database.accountCompletions.put({ ...completion, ownerId });
        await database.accountEvents.put({
          ownerId,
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
    [introduceWords, ownerId, preferences.timezone, refresh],
  );

  const toggleFavorite = useCallback(
    async (vocabularyId: string) => {
      if (!db || !ownerId) return;
      const item = await db.accountVocabulary.get([ownerId, vocabularyId]);
      if (item) {
        await db.accountVocabulary.put({ ...item, favorite: !item.favorite });
      }
      await refresh();
    },
    [ownerId, refresh],
  );

  const value = useMemo(
    () => ({
      ready,
      ownerId,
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
      ownerId,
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
