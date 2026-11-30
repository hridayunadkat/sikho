"use client";

import Dexie, { type EntityTable, type Table } from "dexie";
import type {
  LessonCompletion,
  ProgressEvent,
  UserPreferences,
  UserVocabulary,
} from "@/lib/types";

interface SettingRecord {
  key: string;
  value: UserPreferences;
}

interface OwnedSettingRecord extends SettingRecord {
  ownerId: string;
}

type OwnedUserVocabulary = UserVocabulary & { ownerId: string };
type OwnedProgressEvent = ProgressEvent & { ownerId: string };
type OwnedLessonCompletion = LessonCompletion & { ownerId: string };

export class GujaratiLearningDatabase extends Dexie {
  settings!: EntityTable<SettingRecord, "key">;
  vocabulary!: EntityTable<UserVocabulary, "vocabularyId">;
  events!: EntityTable<ProgressEvent, "id">;
  completions!: EntityTable<LessonCompletion, "id">;
  accountSettings!: Table<OwnedSettingRecord, [string, string]>;
  accountVocabulary!: Table<OwnedUserVocabulary, [string, string]>;
  accountEvents!: Table<OwnedProgressEvent, [string, string]>;
  accountCompletions!: Table<OwnedLessonCompletion, [string, string]>;
  downloads!: EntityTable<{ id: string; downloadedAt: string }, "id">;

  constructor(name = "gujarati-learning") {
    super(name);
    this.version(1).stores({
      settings: "key",
      vocabulary: "vocabularyId, status, favorite, schedule.dueAt",
      events: "id, type, occurredAt, localDate, vocabularyId, lessonId",
      completions: "id, lessonId, completedAt, localDate",
      downloads: "id, downloadedAt",
    });
    this.version(2)
      .stores({
        settings: "key",
        vocabulary: "vocabularyId, status, favorite, schedule.dueAt",
        events: "id, type, occurredAt, localDate, vocabularyId, lessonId",
        completions: "id, lessonId, completedAt, localDate",
        accountSettings: "[ownerId+key], ownerId, key",
        accountVocabulary:
          "[ownerId+vocabularyId], ownerId, vocabularyId, status, favorite, schedule.dueAt",
        accountEvents:
          "[ownerId+id], ownerId, id, type, occurredAt, localDate, vocabularyId, lessonId",
        accountCompletions:
          "[ownerId+id], ownerId, id, lessonId, completedAt, localDate",
        downloads: "id, downloadedAt",
      })
      .upgrade(async (transaction) => {
        const [settings, vocabulary, events, completions] = await Promise.all([
          transaction.table<SettingRecord>("settings").toArray(),
          transaction.table<UserVocabulary>("vocabulary").toArray(),
          transaction.table<ProgressEvent>("events").toArray(),
          transaction.table<LessonCompletion>("completions").toArray(),
        ]);
        await Promise.all([
          transaction
            .table<OwnedSettingRecord>("accountSettings")
            .bulkPut(settings.map((row) => ({ ...row, ownerId: "guest" }))),
          transaction
            .table<OwnedUserVocabulary>("accountVocabulary")
            .bulkPut(vocabulary.map((row) => ({ ...row, ownerId: "guest" }))),
          transaction
            .table<OwnedProgressEvent>("accountEvents")
            .bulkPut(events.map((row) => ({ ...row, ownerId: "guest" }))),
          transaction
            .table<OwnedLessonCompletion>("accountCompletions")
            .bulkPut(completions.map((row) => ({ ...row, ownerId: "guest" }))),
        ]);
      });
  }
}

export const db =
  typeof window === "undefined" ? null : new GujaratiLearningDatabase();

export async function savePreferences(value: UserPreferences, ownerId = "guest") {
  await db?.accountSettings.put({ ownerId, key: "preferences", value });
}

export async function loadPreferences(ownerId = "guest") {
  return (await db?.accountSettings.get([ownerId, "preferences"]))?.value;
}

export async function adoptGuestData(ownerId: string) {
  if (!db || ownerId === "guest") return;
  await db.transaction(
    "rw",
    db.accountSettings,
    db.accountVocabulary,
    db.accountEvents,
    db.accountCompletions,
    async () => {
      const [settings, vocabulary, events, completions] = await Promise.all([
        db!.accountSettings.where("ownerId").equals("guest").toArray(),
        db!.accountVocabulary.where("ownerId").equals("guest").toArray(),
        db!.accountEvents.where("ownerId").equals("guest").toArray(),
        db!.accountCompletions.where("ownerId").equals("guest").toArray(),
      ]);
      if (!settings.length && !vocabulary.length && !events.length && !completions.length) {
        return;
      }
      const existingSettings = await db!.accountSettings.get([
        ownerId,
        "preferences",
      ]);
      if (settings[0]) {
        const guestSettings = settings[0];
        if (!existingSettings) {
          await db!.accountSettings.put({ ...guestSettings, ownerId });
        } else {
          const guestIsNewer =
            new Date(guestSettings.value.updatedAt).getTime() >
            new Date(existingSettings.value.updatedAt).getTime();
          const customFlashcards = new Map(
            [
              ...(existingSettings.value.customFlashcards ?? []),
              ...(guestSettings.value.customFlashcards ?? []),
            ].map((card) => [card.id, card]),
          );
          const flashcardProgress = {
            ...(existingSettings.value.flashcardProgress ?? {}),
          };
          for (const [id, progress] of Object.entries(
            guestSettings.value.flashcardProgress ?? {},
          )) {
            if (
              !flashcardProgress[id] ||
              progress.updatedAt > flashcardProgress[id].updatedAt
            ) {
              flashcardProgress[id] = progress;
            }
          }
          await db!.accountSettings.put({
            ownerId,
            key: "preferences",
            value: {
              ...(guestIsNewer ? existingSettings.value : guestSettings.value),
              ...(guestIsNewer ? guestSettings.value : existingSettings.value),
              customFlashcards: [...customFlashcards.values()],
              flashcardProgress,
            },
          });
        }
      }
      for (const guest of vocabulary) {
        const existing = await db!.accountVocabulary.get([
          ownerId,
          guest.vocabularyId,
        ]);
        if (!existing) {
          await db!.accountVocabulary.put({ ...guest, ownerId });
          continue;
        }
        const guestIsNewer =
          guest.reviewCount > existing.reviewCount ||
          (guest.reviewCount === existing.reviewCount &&
            (guest.lastReviewedAt ?? "") > (existing.lastReviewedAt ?? ""));
        await db!.accountVocabulary.put({
          ...(guestIsNewer ? guest : existing),
          ownerId,
          favorite: guest.favorite || existing.favorite,
          firstLearnedAt:
            guest.firstLearnedAt < existing.firstLearnedAt
              ? guest.firstLearnedAt
              : existing.firstLearnedAt,
        });
      }
      for (const event of events) {
        await db!.accountEvents.put({ ...event, ownerId });
      }
      for (const completion of completions) {
        await db!.accountCompletions.put({ ...completion, ownerId });
      }
      await Promise.all([
        db!.accountSettings.where("ownerId").equals("guest").delete(),
        db!.accountVocabulary.where("ownerId").equals("guest").delete(),
        db!.accountEvents.where("ownerId").equals("guest").delete(),
        db!.accountCompletions.where("ownerId").equals("guest").delete(),
      ]);
    },
  );
}

export async function exportLearningData(ownerId = "guest") {
  if (!db) return null;
  const [settings, vocabulary, events, completions, downloads] =
    await Promise.all([
      db.accountSettings.where("ownerId").equals(ownerId).toArray(),
      db.accountVocabulary.where("ownerId").equals(ownerId).toArray(),
      db.accountEvents.where("ownerId").equals(ownerId).toArray(),
      db.accountCompletions.where("ownerId").equals(ownerId).toArray(),
      db.downloads.toArray(),
    ]);
  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    settings,
    vocabulary,
    events,
    completions,
    downloads,
  };
}
