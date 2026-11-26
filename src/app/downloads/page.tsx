"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db/client-db";
import { lessonsWithItems } from "@/content";

export default function DownloadsPage() {
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());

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

  const save = async (lessonId: string) => {
    const cache = await caches.open("vaato-downloads-v1");
    await cache.add(`/lesson/${lessonId}`);
    const lesson = lessonsWithItems.find((item) => item.id === lessonId);
    if (lesson) {
      const audioCache = await caches.open("vaato-audio-v1");
      await Promise.all(
        lesson.items
          .flatMap((item) => [item.audio.wordUrl, item.audio.exampleUrl])
          .filter((url): url is string => Boolean(url))
          .map((url) => audioCache.add(url).catch(() => null)),
      );
    }
    await db?.downloads.put({ id: lessonId, downloadedAt: new Date().toISOString() });
    await refresh();
  };

  const remove = async (lessonId: string) => {
    const cache = await caches.open("vaato-downloads-v1");
    await cache.delete(`/lesson/${lessonId}`);
    const audioCache = await caches.open("vaato-audio-v1");
    const lesson = lessonsWithItems.find((item) => item.id === lessonId);
    if (lesson) {
      await Promise.all(
        lesson.items
          .flatMap((item) => [item.audio.wordUrl, item.audio.exampleUrl])
          .filter((url): url is string => Boolean(url))
          .map((url) => audioCache.delete(url)),
      );
    }
    await db?.downloads.delete(lessonId);
    await refresh();
  };

  return (
    <main className="page">
      <header className="mb-7 flex items-center gap-3">
        <Link href="/profile" className="grid size-11 place-items-center rounded-full"><ArrowLeft /></Link>
        <div>
          <p className="eyebrow">Offline access</p>
          <h1 className="text-3xl font-black">Downloads</h1>
        </div>
      </header>
      <p className="mb-6 text-sm leading-6 text-muted">
        Downloaded lessons and their text exercises work offline. Audio is included
        only when a real audio response has already been cached.
      </p>
      <div className="grid gap-3">
        {lessonsWithItems.map((lesson) => {
          const saved = downloaded.has(lesson.id);
          return (
            <article className="card flex items-center gap-3 p-4" key={lesson.id}>
              <span className={`grid size-11 place-items-center rounded-2xl ${saved ? "bg-teal text-white" : "bg-[var(--surface-2)]"}`}>
                {saved ? <Check size={20} /> : <Download size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-muted">LESSON {lesson.order}</p>
                <h2 className="truncate font-black">{lesson.title}</h2>
                <p className="text-xs text-muted">{lesson.items.length} phrases</p>
              </div>
              <button
                className="grid size-11 place-items-center rounded-full"
                aria-label={saved ? "Remove download" : "Download lesson"}
                onClick={() => void (saved ? remove(lesson.id) : save(lesson.id))}
              >
                {saved ? <Trash2 size={19} /> : <Download size={19} />}
              </button>
            </article>
          );
        })}
      </div>
    </main>
  );
}
