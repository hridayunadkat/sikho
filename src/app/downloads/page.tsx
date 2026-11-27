"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Download, Trash2 } from "lucide-react";
import { curriculum, lessonsWithItems } from "@/content";
import { db } from "@/lib/db/client-db";

const lessonById = new Map(
  lessonsWithItems.map((lesson) => [lesson.id, lesson]),
);

function assetsForUnit(unitId: string) {
  const unit = curriculum.units.find((entry) => entry.id === unitId);
  const lessons =
    unit?.lessonIds
      .map((lessonId) => lessonById.get(lessonId))
      .filter((lesson): lesson is (typeof lessonsWithItems)[number] =>
        Boolean(lesson),
      ) ?? [];
  const audio = lessons.flatMap((lesson) => [
    ...lesson.items.flatMap((item) =>
      [item.audio.wordUrl, item.audio.exampleUrl].filter(
        (url): url is string => Boolean(url),
      ),
    ),
    ...(lesson.dialogue?.turns.map((turn) => turn.audioUrl) ?? []),
  ]);
  return { lessons, audio: [...new Set(audio)] };
}

export default function DownloadsPage() {
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = async () => {
    const rows = await db?.downloads.toArray();
    setDownloaded(new Set(rows?.map((row) => row.id) ?? []));
  };

  useEffect(() => {
    let active = true;
    void db?.downloads.toArray().then((rows) => {
      if (active) setDownloaded(new Set(rows.map((row) => row.id)));
    });
    return () => {
      active = false;
    };
  }, []);

  const save = async (unitId: string) => {
    setBusy(unitId);
    try {
      const { lessons, audio } = assetsForUnit(unitId);
      const pageCache = await caches.open("sikho-downloads-v2");
      const audioCache = await caches.open("sikho-audio-v2");
      await Promise.all([
        ...lessons.map((lesson) =>
          pageCache.add(`/lesson/${lesson.id}`).catch(() => null),
        ),
        ...audio.map((url) => audioCache.add(url).catch(() => null)),
      ]);
      await db?.downloads.put({
        id: unitId,
        downloadedAt: new Date().toISOString(),
      });
      await refresh();
    } finally {
      setBusy(null);
    }
  };

  const remove = async (unitId: string) => {
    setBusy(unitId);
    try {
      const { lessons, audio } = assetsForUnit(unitId);
      const pageCache = await caches.open("sikho-downloads-v2");
      const audioCache = await caches.open("sikho-audio-v2");
      await Promise.all([
        ...lessons.map((lesson) =>
          pageCache.delete(`/lesson/${lesson.id}`),
        ),
        ...audio.map((url) => audioCache.delete(url)),
      ]);
      await db?.downloads.delete(unitId);
      await refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="page">
      <header className="mb-7 flex items-center gap-3">
        <Link
          href="/profile"
          className="grid size-11 place-items-center rounded-full"
        >
          <ArrowLeft />
        </Link>
        <div>
          <p className="eyebrow">Offline access</p>
          <h1 className="text-3xl font-black">Downloads</h1>
        </div>
      </header>
      <p className="mb-6 text-sm leading-6 text-muted">
        Save a complete unit—including its conversation audio—for practice
        without a connection.
      </p>
      <div className="grid gap-3">
        {curriculum.units.map((unit) => {
          const saved = downloaded.has(unit.id);
          const isBusy = busy === unit.id;
          return (
            <article className="card flex items-center gap-3 p-4" key={unit.id}>
              <span
                className={`grid size-11 place-items-center rounded-2xl ${
                  saved ? "bg-teal text-white" : "bg-[var(--surface-2)]"
                }`}
              >
                {saved ? <Check size={20} /> : <Download size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-muted">
                  UNIT {unit.order}
                </p>
                <h2 className="truncate font-black">{unit.title}</h2>
                <p className="text-xs text-muted">
                  {unit.lessonIds.length} lessons with audio
                </p>
              </div>
              <button
                className="grid size-11 place-items-center rounded-full disabled:opacity-50"
                aria-label={saved ? "Remove unit download" : "Download unit"}
                disabled={Boolean(busy)}
                onClick={() =>
                  void (saved ? remove(unit.id) : save(unit.id))
                }
              >
                {isBusy ? (
                  <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : saved ? (
                  <Trash2 size={19} />
                ) : (
                  <Download size={19} />
                )}
              </button>
            </article>
          );
        })}
      </div>
    </main>
  );
}
