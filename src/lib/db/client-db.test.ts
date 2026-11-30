import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { GujaratiLearningDatabase } from "./client-db";
import { defaultPreferences, type UserVocabulary } from "@/lib/types";
import { initialSchedule } from "@/lib/srs/sm2";

const databaseNames: string[] = [];

afterEach(async () => {
  await Promise.all(databaseNames.splice(0).map((name) => Dexie.delete(name)));
});

describe("account-isolated learning database", () => {
  it("migrates version-one progress into the guest partition", async () => {
    const name = `migration-${crypto.randomUUID()}`;
    databaseNames.push(name);
    const legacy = new Dexie(name);
    legacy.version(1).stores({
      settings: "key",
      vocabulary: "vocabularyId, status, favorite, schedule.dueAt",
      events: "id, type, occurredAt, localDate, vocabularyId, lessonId",
      completions: "id, lessonId, completedAt, localDate",
      downloads: "id, downloadedAt",
    });
    await legacy.open();
    const preferences = { ...defaultPreferences(), name: "Mira" };
    const vocabulary: UserVocabulary = {
      vocabularyId: "gu-test",
      firstLearnedAt: "2026-11-27T12:00:00.000Z",
      reviewCount: 0,
      correctCount: 0,
      mistakeCount: 0,
      status: "new",
      favorite: false,
      schedule: initialSchedule(new Date("2026-11-27T12:00:00.000Z")),
    };
    await legacy.table("settings").put({ key: "preferences", value: preferences });
    await legacy.table("vocabulary").put(vocabulary);
    legacy.close();

    const migrated = new GujaratiLearningDatabase(name);
    await migrated.open();

    expect(
      (await migrated.accountSettings.get(["guest", "preferences"]))?.value.name,
    ).toBe("Mira");
    expect(
      (await migrated.accountVocabulary.get(["guest", "gu-test"]))?.vocabularyId,
    ).toBe("gu-test");
    migrated.close();
  });

  it("keeps records with matching ids separate between accounts", async () => {
    const name = `partition-${crypto.randomUUID()}`;
    databaseNames.push(name);
    const database = new GujaratiLearningDatabase(name);
    await database.open();
    const base: UserVocabulary = {
      vocabularyId: "gu-shared",
      firstLearnedAt: "2026-11-27T12:00:00.000Z",
      reviewCount: 0,
      correctCount: 0,
      mistakeCount: 0,
      status: "new",
      favorite: false,
      schedule: initialSchedule(new Date("2026-11-27T12:00:00.000Z")),
    };
    await database.accountVocabulary.bulkPut([
      { ...base, ownerId: "user:alice", favorite: true },
      { ...base, ownerId: "user:bob", favorite: false },
    ]);

    expect(
      (await database.accountVocabulary.get(["user:alice", "gu-shared"]))?.favorite,
    ).toBe(true);
    expect(
      (await database.accountVocabulary.get(["user:bob", "gu-shared"]))?.favorite,
    ).toBe(false);
    database.close();
  });
});
