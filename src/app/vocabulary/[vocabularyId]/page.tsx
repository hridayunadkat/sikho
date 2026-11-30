"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Heart } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AudioButton } from "@/components/audio-button";
import { vocabularyById } from "@/content";

export default function VocabularyDetailPage() {
  const params = useParams<{ vocabularyId: string }>();
  const router = useRouter();
  const { vocabulary, toggleFavorite } = useApp();
  const item = vocabularyById.get(params.vocabularyId);
  const progress = vocabulary.find((entry) => entry.vocabularyId === params.vocabularyId);

  if (!item) return <main className="page">Vocabulary item not found.</main>;

  return (
    <main className="page">
      <header className="mb-8 flex items-center justify-between">
        <button className="grid size-11 place-items-center rounded-full" onClick={() => router.back()} aria-label="Go back">
          <ArrowLeft />
        </button>
        <p className="text-sm font-black">Word details</p>
        <button
          className="grid size-11 place-items-center rounded-full"
          onClick={() => progress && void toggleFavorite(item.id)}
          aria-label="Toggle favorite"
        >
          <Heart className={progress?.favorite ? "text-brand" : "text-muted"} fill={progress?.favorite ? "currentColor" : "none"} />
        </button>
      </header>

      <section className="card p-6 text-center">
        <AudioButton
          text={item.gujarati}
          label={`Play ${item.english}`}
          src={item.audio.wordUrl}
          showSlow
        />
        <p className="mt-5 text-4xl font-black text-teal">{item.transliteration}</p>
        <p className="gujarati mt-3 text-xl font-bold text-muted">{item.gujarati}</p>
        <p className="mt-1 text-sm text-muted">“{item.pronunciation}”</p>
        <p className="mt-5 text-2xl font-black">{item.english}</p>
        <p className="mt-1 text-xs font-bold uppercase text-muted">{item.partOfSpeech.replace("_", " ")}</p>
      </section>

      <section className="card mt-4 p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="eyebrow">In conversation</p>
          <AudioButton
            text={item.exampleGujarati}
            label="Play example sentence"
            src={item.audio.exampleUrl}
            showSlow
          />
        </div>
        <p className="text-lg font-black text-teal">{item.exampleTransliteration}</p>
        <p className="gujarati mt-2 text-sm font-semibold text-muted">{item.exampleGujarati}</p>
        <p className="mt-1 text-sm text-muted">{item.exampleEnglish}</p>
      </section>

      {progress && (
        <section className="card mt-4 p-5">
          <p className="eyebrow mb-4">Your review history</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              [progress.status, "Status"],
              [String(progress.reviewCount), "Reviews"],
              [
                progress.reviewCount
                  ? `${Math.round((progress.correctCount / progress.reviewCount) * 100)}%`
                  : "—",
                "Accuracy",
              ],
            ].map(([value, label]) => (
              <div key={label}>
                <p className="font-black capitalize">{value}</p>
                <p className="mt-1 text-xs text-muted">{label}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t pt-4 text-xs text-muted" style={{ borderColor: "var(--border)" }}>
            Next review: {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(progress.schedule.dueAt))}
          </p>
        </section>
      )}

      <section className="mt-6 text-xs leading-5 text-muted">
        <p><strong>Content source:</strong> {item.source.name}</p>
        <p><strong>License:</strong> {item.source.license}</p>
        <p><strong>Review:</strong> Needs native-speaker review</p>
      </section>
    </main>
  );
}
