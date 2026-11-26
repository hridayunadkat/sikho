"use client";

import Dexie, { type EntityTable } from "dexie";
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

export class GujaratiLearningDatabase extends Dexie {
  settings!: EntityTable<SettingRecord, "key">;
  vocabulary!: EntityTable<UserVocabulary, "vocabularyId">;
  events!: EntityTable<ProgressEvent, "id">;
  completions!: EntityTable<LessonCompletion, "id">;
  downloads!: EntityTable<{ id: string; downloadedAt: string }, "id">;

  constructor() {
    super("gujarati-learning");
    this.version(1).stores({
      settings: "key",
      vocabulary: "vocabularyId, status, favorite, schedule.dueAt",
      events: "id, type, occurredAt, localDate, vocabularyId, lessonId",
      completions: "id, lessonId, completedAt, localDate",
      downloads: "id, downloadedAt",
    });
  }
}

export const db =
  typeof window === "undefined" ? null : new GujaratiLearningDatabase();

export async function savePreferences(value: UserPreferences) {
  await db?.settings.put({ key: "preferences", value });
}

export async function loadPreferences() {
  return (await db?.settings.get("preferences"))?.value;
}

export async function exportLearningData() {
  if (!db) return null;
  const [settings, vocabulary, events, completions, downloads] =
    await Promise.all([
      db.settings.toArray(),
      db.vocabulary.toArray(),
      db.events.toArray(),
      db.completions.toArray(),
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
