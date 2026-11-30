"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AudioButton } from "@/components/audio-button";
import { vocabularyById } from "@/content";
import { isDue, type RecallQuality } from "@/lib/srs/sm2";

export default function ReviewPage() {
  const { ready, vocabulary, reviewWord } = useApp();
  const [mode] = useState(() =>
    typeof window === "undefined"
      ? "due"
      : new URLSearchParams(window.location.search).get("mode") ?? "due",
  );
  const [selectedIds] = useState<string[]>(() =>
    typeof window === "undefined"
      ? []
      : (new URLSearchParams(window.location.search).get("ids") ?? "")
          .split(",")
          .filter(Boolean),
  );
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [queueIds, setQueueIds] = useState<string[] | null>(null);

  const candidates = useMemo(
    () =>
      mode === "selected"
        ? vocabulary.filter((item) => selectedIds.includes(item.vocabularyId))
        : mode === "difficult"
        ? vocabulary.filter((item) => item.mistakeCount > 0).sort((a, b) => b.mistakeCount - a.mistakeCount)
        : vocabulary.filter((item) => isDue(item.schedule)),
    [mode, selectedIds, vocabulary],
  );

  useEffect(() => {
    if (ready && queueIds === null) {
      const timer = window.setTimeout(
        () =>
          setQueueIds(
            candidates
              .filter((item) => vocabularyById.has(item.vocabularyId))
              .map((item) => item.vocabularyId),
          ),
        0,
      );
      return () => window.clearTimeout(timer);
    }
  }, [candidates, queueIds, ready]);

  const queue = useMemo(() => {
    if (!queueIds) return [];
    return queueIds
      .map((id) => vocabulary.find((item) => item.vocabularyId === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [queueIds, vocabulary]);
  const progress = queue[index];
  const item = progress && vocabularyById.get(progress.vocabularyId);

  const grade = async (quality: RecallQuality) => {
    if (!item) return;
    await reviewWord(item.id, quality, quality >= 3);
    setRevealed(false);
    if (index + 1 >= queue.length) setDone(true);
    else setIndex(index + 1);
  };

  if (!ready || queueIds === null) {
    return (
      <main className="page flex min-h-dvh items-center justify-center">
        <p className="text-sm font-bold text-muted">Preparing your review…</p>
      </main>
    );
  }

  if (!item || done) {
    return (
      <main className="page flex min-h-dvh flex-col items-center justify-center text-center">
        <CheckCircle2 className="mb-5 text-teal" size={72} />
        <h1 className="text-3xl font-black">{done ? "Review complete" : "You’re all caught up"}</h1>
        <p className="mt-3 text-muted">
          {done ? "Your next review dates have been updated." : "There are no matching words to review yet."}
        </p>
        <Link href="/vocabulary" className="button-primary mt-8 no-underline">Back to vocabulary</Link>
      </main>
    );
  }

  return (
    <main className="page flex min-h-dvh flex-col">
      <header className="mb-6 flex items-center gap-3">
        <Link
          href="/vocabulary"
          className="grid size-11 place-items-center rounded-full"
          aria-label="Back to vocabulary"
        >
          <ArrowLeft />
        </Link>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full rounded-full bg-teal" style={{ width: `${((index + 1) / queue.length) * 100}%` }} />
        </div>
        <span className="text-sm font-black">{index + 1}/{queue.length}</span>
      </header>
      <p className="eyebrow text-center">{mode === "difficult" ? "Difficult words" : "Due review"}</p>
      <section className="card my-auto p-7 text-center">
        <AudioButton
          text={item.gujarati}
          label={`Play ${item.english}`}
          src={item.audio.wordUrl}
          showSlow
        />
        <p className="mt-7 text-4xl font-black text-teal">{item.transliteration}</p>
        <p className="gujarati mt-3 text-xl font-bold text-muted">{item.gujarati}</p>
        {revealed ? (
          <div className="mt-6 border-t pt-6" style={{ borderColor: "var(--border)" }}>
            <p className="text-2xl font-black">{item.english}</p>
            <p className="mt-1 text-sm text-muted">“{item.pronunciation}”</p>
            <p className="mt-5 font-bold text-teal">{item.exampleTransliteration}</p>
            <p className="gujarati mt-1 text-sm text-muted">{item.exampleGujarati}</p>
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">Recall the meaning before revealing.</p>
        )}
      </section>
      {!revealed ? (
        <button className="button-primary w-full" onClick={() => setRevealed(true)}>Reveal answer</button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {([
            [1, "Again"],
            [3, "Hard"],
            [4, "Good"],
            [5, "Easy"],
          ] as Array<[RecallQuality, string]>).map(([quality, label]) => (
            <button className={quality >= 4 ? "button-primary px-2" : "button-secondary px-2"} key={quality} onClick={() => void grade(quality)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
