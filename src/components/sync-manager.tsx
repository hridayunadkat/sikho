"use client";

import { useEffect, useRef, useState } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useApp } from "@/components/app-provider";
import { vocabularyById } from "@/content";
import { db, savePreferences } from "@/lib/db/client-db";
import { initialSchedule } from "@/lib/srs/sm2";
import type {
  FlashcardProgress,
  LearningStatus,
  ReviewSchedule,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

function mergeFlashcardProgress(
  local: Record<string, FlashcardProgress>,
  remote: Record<string, FlashcardProgress>,
) {
  const merged = { ...local };
  for (const [id, progress] of Object.entries(remote)) {
    if (
      !merged[id] ||
      progress.updatedAt > merged[id].updatedAt
    ) {
      merged[id] = progress;
    }
  }
  return merged;
}

export function SyncManager() {
  const { ready, ownerId, preferences, vocabulary, events, completions, refresh } = useApp();
  const lastFingerprint = useRef("");
  const [authToken, setAuthToken] = useState<string | null>();

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const supabase = createClient();
    let active = true;
    void supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (active) setAuthToken(data.session?.access_token ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      lastFingerprint.current = "";
      setAuthToken(session?.access_token ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready || !ownerId || !authToken || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const fingerprint = JSON.stringify([
      preferences,
      vocabulary.map((item) => [
        item.vocabularyId,
        item.reviewCount,
        item.correctCount,
        item.mistakeCount,
        item.status,
        item.favorite,
        item.lastReviewedAt,
        item.schedule,
      ]),
      events[0]?.id,
      completions[0]?.id,
    ]);
    if (fingerprint === lastFingerprint.current) return;

    const synchronize = async () => {
      const authorization = { authorization: `Bearer ${authToken}` };
      const remoteResponse = await fetch("/api/sync", { headers: authorization });
      if (remoteResponse.ok) {
        const remoteBody = (await remoteResponse.json()) as {
          state?: {
            preferences?: { settings?: Partial<typeof preferences> } | null;
            vocabulary?: Array<Record<string, unknown>>;
            progressEvents?: Array<Record<string, unknown>>;
            lessonCompletions?: Array<Record<string, unknown>>;
          };
        };
        const remoteState = remoteBody.state;
        const remote = remoteState?.preferences?.settings;
        let pulledRemoteProgress = false;
        if (db && remoteState) {
          await db.transaction(
            "rw",
            db.accountVocabulary,
            db.accountEvents,
            db.accountCompletions,
            async () => {
              for (const row of remoteState.vocabulary ?? []) {
                const vocabularyId = String(row.term_key);
                const local = await db!.accountVocabulary.get([
                  ownerId,
                  vocabularyId,
                ]);
                const remoteReviewCount = Number(row.review_count ?? 0);
                const remoteReviewedAt = String(row.last_reviewed_at ?? "");
                const localReviewedAt = local?.lastReviewedAt ?? "";
                if (
                  local &&
                  (local.reviewCount > remoteReviewCount ||
                    (local.reviewCount === remoteReviewCount &&
                      localReviewedAt >= remoteReviewedAt))
                ) {
                  continue;
                }
                await db!.accountVocabulary.put({
                  ownerId,
                  vocabularyId,
                  firstLearnedAt:
                    (row.learned_at as string | null) ??
                    local?.firstLearnedAt ??
                    new Date().toISOString(),
                  lastReviewedAt:
                    (row.last_reviewed_at as string | null) ??
                    local?.lastReviewedAt,
                  reviewCount: remoteReviewCount,
                  correctCount: Number(row.correct_count ?? 0),
                  mistakeCount: Number(row.mistake_count ?? 0),
                  status: String(row.status ?? "new") as LearningStatus,
                  favorite: Boolean(row.favorite),
                  schedule:
                    (row.schedule as ReviewSchedule | undefined) ??
                    local?.schedule ??
                    initialSchedule(),
                });
                pulledRemoteProgress = true;
              }
              for (const row of remoteState.progressEvents ?? []) {
                const id = String(row.event_id);
                if (await db!.accountEvents.get([ownerId, id])) continue;
                const payload = (row.payload ?? {}) as Record<string, unknown>;
                await db!.accountEvents.put({
                  ownerId,
                  id,
                  type: String(row.event_type) as "vocabulary_introduced" | "review" | "lesson_completed",
                  occurredAt: String(row.occurred_at),
                  localDate: String(payload.localDate ?? String(row.occurred_at).slice(0, 10)),
                  vocabularyId: payload.vocabularyId ? String(payload.vocabularyId) : undefined,
                  lessonId: row.lesson_id ? String(row.lesson_id) : undefined,
                  correct: typeof payload.correct === "boolean" ? payload.correct : undefined,
                  quality: typeof payload.quality === "number" ? payload.quality : undefined,
                  xp: typeof payload.xp === "number" ? payload.xp : undefined,
                });
                pulledRemoteProgress = true;
              }
              for (const row of remoteState.lessonCompletions ?? []) {
                const id = String(row.completion_id);
                if (await db!.accountCompletions.get([ownerId, id])) continue;
                const metadata = (row.metadata ?? {}) as Record<string, unknown>;
                await db!.accountCompletions.put({
                  ownerId,
                  id,
                  lessonId: String(row.lesson_id),
                  completedAt: String(row.completed_at),
                  localDate: String(metadata.localDate ?? String(row.completed_at).slice(0, 10)),
                  xp: Number(metadata.xp ?? 0),
                  accuracy: Number(row.score ?? 0),
                  objectivesMet: Array.isArray(metadata.objectivesMet)
                    ? metadata.objectivesMet.map(String)
                    : [],
                  rolePlayScore:
                    typeof metadata.rolePlayScore === "number"
                      ? metadata.rolePlayScore
                      : undefined,
                });
                pulledRemoteProgress = true;
              }
            },
          );
        }
        const remoteUpdatedAt = remote?.updatedAt;
        const remoteIsNewer =
          typeof remoteUpdatedAt === "string" &&
          new Date(remoteUpdatedAt).getTime() >
            new Date(preferences.updatedAt).getTime();
        const customFlashcards = new Map(
          [
            ...(preferences.customFlashcards ?? []),
            ...(remote?.customFlashcards ?? []),
          ].map((card) => [card.id, card]),
        );
        const mergedFlashcards = [...customFlashcards.values()];
        const hasNewRemoteCards = mergedFlashcards.length > preferences.customFlashcards.length;
        const mergedFlashcardProgress = mergeFlashcardProgress(
          preferences.flashcardProgress,
          remote?.flashcardProgress ?? {},
        );
        const hasNewRemoteProgress =
          JSON.stringify(mergedFlashcardProgress) !==
          JSON.stringify(preferences.flashcardProgress);
        if (remoteIsNewer || hasNewRemoteCards || hasNewRemoteProgress) {
          await savePreferences(
            {
              ...preferences,
              ...(remoteIsNewer ? remote : {}),
              customFlashcards: mergedFlashcards,
              flashcardProgress: mergedFlashcardProgress,
            },
            ownerId,
          );
          lastFingerprint.current = fingerprint;
          await refresh();
          return;
        }
        if (pulledRemoteProgress) {
          lastFingerprint.current = fingerprint;
          await refresh();
          return;
        }
      } else {
        return;
      }

      const response = await fetch("/api/sync", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...authorization,
        },
        body: JSON.stringify({
          profile: { displayName: preferences.name || null, avatarUrl: null },
          preferences: {
            locale: "gu-IN",
            timezone: preferences.timezone,
            remindersEnabled: preferences.pushEnabled || preferences.emailEnabled,
            reminderTime: preferences.reminderTime,
            settings: preferences,
          },
          vocabulary: vocabulary
            .map((progress) => {
              const item = vocabularyById.get(progress.vocabularyId);
              if (!item) return null;
              return {
              termKey: progress.vocabularyId,
              gujarati: item.gujarati,
              transliteration: item.transliteration,
              translation: item.english,
              status: progress.status,
              learnedAt: progress.firstLearnedAt,
              lastReviewedAt: progress.lastReviewedAt ?? null,
              reviewCount: progress.reviewCount,
              correctCount: progress.correctCount,
              mistakeCount: progress.mistakeCount,
              favorite: progress.favorite,
              schedule: progress.schedule,
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null),
          progressEvents: events.slice(0, 1000).map((event) => ({
            eventId: event.id,
            eventType: event.type,
            lessonId: event.lessonId ?? null,
            occurredAt: event.occurredAt,
            payload: {
              localDate: event.localDate,
              vocabularyId: event.vocabularyId ?? null,
              correct: event.correct ?? null,
              quality: event.quality ?? null,
              xp: event.xp ?? null,
            },
          })),
          lessonCompletions: completions.slice(0, 1000).map((completion) => ({
            completionId: completion.id,
            lessonId: completion.lessonId,
            completedAt: completion.completedAt,
            score: completion.accuracy,
            metadata: {
              localDate: completion.localDate,
              xp: completion.xp,
              clientCompletionId: completion.id,
              objectivesMet: completion.objectivesMet ?? [],
              rolePlayScore: completion.rolePlayScore ?? null,
            },
          })),
          pushSubscriptions: [],
          reminderDeliveries: [],
        }),
      });
      if (response.ok) {
        const body = (await response.json()) as {
          state?: {
            vocabulary?: Array<Record<string, unknown>>;
            progressEvents?: Array<Record<string, unknown>>;
            lessonCompletions?: Array<Record<string, unknown>>;
          };
        };
        if (db && body.state) {
          const state = body.state;
          await db.transaction(
            "rw",
            db.accountVocabulary,
            db.accountEvents,
            db.accountCompletions,
            async () => {
              for (const row of state.vocabulary ?? []) {
                const vocabularyId = String(row.term_key);
                const local = await db!.accountVocabulary.get([
                  ownerId,
                  vocabularyId,
                ]);
                const schedule =
                  (row.schedule as ReviewSchedule | undefined) ??
                  local?.schedule ??
                  initialSchedule();
                await db!.accountVocabulary.put({
                  ownerId,
                  vocabularyId,
                  firstLearnedAt:
                    (row.learned_at as string | null) ??
                    local?.firstLearnedAt ??
                    new Date().toISOString(),
                  lastReviewedAt:
                    (row.last_reviewed_at as string | null) ??
                    local?.lastReviewedAt,
                  reviewCount: Number(row.review_count ?? local?.reviewCount ?? 0),
                  correctCount: Number(row.correct_count ?? local?.correctCount ?? 0),
                  mistakeCount: Number(row.mistake_count ?? local?.mistakeCount ?? 0),
                  status: String(row.status ?? local?.status ?? "new") as LearningStatus,
                  favorite: Boolean(row.favorite ?? local?.favorite),
                  schedule,
                });
              }
              for (const row of state.progressEvents ?? []) {
                const payload = (row.payload ?? {}) as Record<string, unknown>;
                await db!.accountEvents.put({
                  ownerId,
                  id: String(row.event_id),
                  type: String(row.event_type) as "vocabulary_introduced" | "review" | "lesson_completed",
                  occurredAt: String(row.occurred_at),
                  localDate: String(payload.localDate ?? String(row.occurred_at).slice(0, 10)),
                  vocabularyId: payload.vocabularyId ? String(payload.vocabularyId) : undefined,
                  lessonId: row.lesson_id ? String(row.lesson_id) : undefined,
                  correct: typeof payload.correct === "boolean" ? payload.correct : undefined,
                  quality: typeof payload.quality === "number" ? payload.quality : undefined,
                  xp: typeof payload.xp === "number" ? payload.xp : undefined,
                });
              }
              for (const row of state.lessonCompletions ?? []) {
                const metadata = (row.metadata ?? {}) as Record<string, unknown>;
                await db!.accountCompletions.put({
                  ownerId,
                  id: String(row.completion_id),
                  lessonId: String(row.lesson_id),
                  completedAt: String(row.completed_at),
                  localDate: String(metadata.localDate ?? String(row.completed_at).slice(0, 10)),
                  xp: Number(metadata.xp ?? 0),
                  accuracy: Number(row.score ?? 0),
                  objectivesMet: Array.isArray(metadata.objectivesMet)
                    ? metadata.objectivesMet.map(String)
                    : [],
                  rolePlayScore:
                    typeof metadata.rolePlayScore === "number"
                      ? metadata.rolePlayScore
                      : undefined,
                });
              }
            },
          );
          await refresh();
        }
        lastFingerprint.current = fingerprint;
      }
    };

    let active = true;
    let retryTimer: number | undefined;
    let retryCount = 0;
    const run = async () => {
      try {
        await synchronize();
      } catch (error) {
        console.error("Progress synchronization failed", error);
        if (active && navigator.onLine) {
          retryCount += 1;
          retryTimer = window.setTimeout(
            () => void run(),
            Math.min(30_000, 1_500 * 2 ** retryCount),
          );
        }
      }
    };
    const timer = window.setTimeout(() => void run(), 1200);
    return () => {
      active = false;
      window.clearTimeout(timer);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [authToken, completions, events, ownerId, preferences, ready, refresh, vocabulary]);

  return null;
}
