"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/components/app-provider";
import { vocabularyById } from "@/content";
import { db, savePreferences } from "@/lib/db/client-db";
import { initialSchedule } from "@/lib/srs/sm2";
import type { LearningStatus, ReviewSchedule } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

export function SyncManager() {
  const { ready, preferences, vocabulary, events, completions, refresh } = useApp();
  const lastFingerprint = useRef("");

  useEffect(() => {
    if (!ready || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const fingerprint = JSON.stringify([
      preferences,
      vocabulary.map((item) => [item.vocabularyId, item.reviewCount, item.schedule.dueAt]),
      events[0]?.id,
      completions[0]?.id,
    ]);
    if (fingerprint === lastFingerprint.current) return;

    const synchronize = async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const authorization = { authorization: `Bearer ${session.access_token}` };
      const remoteResponse = await fetch("/api/sync", { headers: authorization });
      if (remoteResponse.ok) {
        const remoteBody = (await remoteResponse.json()) as {
          state?: { preferences?: { settings?: Partial<typeof preferences> } | null };
        };
        const remote = remoteBody.state?.preferences?.settings;
        if (
          remote?.updatedAt &&
          new Date(remote.updatedAt).getTime() > new Date(preferences.updatedAt).getTime()
        ) {
          await savePreferences({ ...preferences, ...remote });
          lastFingerprint.current = fingerprint;
          await refresh();
          return;
        }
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
            db.vocabulary,
            db.events,
            db.completions,
            async () => {
              for (const row of state.vocabulary ?? []) {
                const vocabularyId = String(row.term_key);
                const local = await db!.vocabulary.get(vocabularyId);
                const schedule =
                  (row.schedule as ReviewSchedule | undefined) ??
                  local?.schedule ??
                  initialSchedule();
                await db!.vocabulary.put({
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
                await db!.events.put({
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
                await db!.completions.put({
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

    const timer = window.setTimeout(() => void synchronize(), 1200);
    return () => window.clearTimeout(timer);
  }, [completions, events, preferences, ready, refresh, vocabulary]);

  return null;
}
