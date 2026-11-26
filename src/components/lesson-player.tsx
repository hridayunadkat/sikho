"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Heart, Lightbulb, X } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AudioButton } from "@/components/audio-button";
import {
  curriculum,
  vocabularyById,
  type Lesson,
  type VocabularyItem,
} from "@/content";
import { isDue } from "@/lib/srs/sm2";

type LessonWithItems = Lesson & { items: VocabularyItem[] };
type ExerciseKind =
  | "meaning"
  | "reverse"
  | "listen"
  | "match"
  | "arrange"
  | "flashcard"
  | "typing";

const kinds: ExerciseKind[] = [
  "meaning",
  "reverse",
  "listen",
  "match",
  "arrange",
  "flashcard",
  "typing",
];

const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function optionsFor(item: VocabularyItem, index: number, field: "english" | "gujarati") {
  const candidates = curriculum.items
    .filter((candidate) => candidate.id !== item.id)
    .slice((index * 3) % Math.max(1, curriculum.items.length - 4));
  const seen = new Set([item[field]]);
  const distractors = candidates.filter((candidate) => {
    if (seen.has(candidate[field])) return false;
    seen.add(candidate[field]);
    return true;
  }).slice(0, 3);
  return [...distractors.map((candidate) => candidate[field]), item[field]].sort(
    (a, b) => (a.length * 7 + index) % 11 - (b.length * 7 + index) % 11,
  );
}

export function LessonPlayer({ lesson }: { lesson: LessonWithItems }) {
  const router = useRouter();
  const { preferences, vocabulary, introduceWords, reviewWord, completeLesson } = useApp();
  const [phase, setPhase] = useState<"intro" | "exercise" | "summary">("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [arranged, setArranged] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const practiceItems = useMemo(() => {
    const lessonIds = new Set(lesson.itemIds);
    const due = vocabulary
      .filter((progress) => isDue(progress.schedule) && !lessonIds.has(progress.vocabularyId))
      .map((progress) => vocabularyById.get(progress.vocabularyId))
      .filter((entry): entry is VocabularyItem => Boolean(entry))
      .slice(0, 3);
    return [...due, ...lesson.items];
  }, [lesson.itemIds, lesson.items, vocabulary]);
  const item =
    phase === "intro"
      ? lesson.items[index % lesson.items.length]
      : practiceItems[index % practiceItems.length];
  const kind = kinds[index % kinds.length];
  const totalExercises = Math.max(7, practiceItems.length);
  const progress =
    phase === "intro"
      ? ((index + 1) / lesson.items.length) * 35
      : 35 + ((index + 1) / totalExercises) * 65;

  useEffect(() => {
    void introduceWords(lesson.itemIds);
  }, [introduceWords, lesson.itemIds]);

  useEffect(() => {
    if (!result || !preferences.autoPlayAudio) return;
    const play = async () => {
      const response = await fetch(
        item.audio.wordUrl ??
          `/api/audio?text=${encodeURIComponent(item.gujarati)}`,
      ).catch(() => null);
      if (response?.ok) {
        const url = URL.createObjectURL(await response.blob());
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play().catch(() => URL.revokeObjectURL(url));
        return;
      }
      if ("speechSynthesis" in window) {
        const voice = speechSynthesis
          .getVoices()
          .find((candidate) => candidate.lang.toLowerCase().startsWith("gu"));
        if (voice) {
          const utterance = new SpeechSynthesisUtterance(item.gujarati);
          utterance.lang = "gu-IN";
          utterance.voice = voice;
          speechSynthesis.speak(utterance);
        }
      }
    };
    void play();
  }, [
    item.audio.wordUrl,
    item.gujarati,
    preferences.autoPlayAudio,
    result,
  ]);

  const choices = useMemo(
    () =>
      optionsFor(
        item,
        index,
        kind === "meaning" || kind === "listen" || kind === "match"
          ? "english"
          : "gujarati",
      ),
    [index, item, kind],
  );
  const sentenceTokens = useMemo(
    () => item.exampleGujarati.replace(/[.,?!।]/g, "").split(/\s+/).filter(Boolean),
    [item.exampleGujarati],
  );
  const shuffledTokens = useMemo(
    () => [...sentenceTokens].sort((a, b) => (a.charCodeAt(0) % 5) - (b.charCodeAt(0) % 5)),
    [sentenceTokens],
  );

  const check = async () => {
    let correct = false;
    if (kind === "meaning" || kind === "listen" || kind === "match") {
      correct = selected === item.english;
    } else if (kind === "reverse") {
      correct = selected === item.gujarati;
    } else if (kind === "typing") {
      const accepted = [item.transliteration, ...item.acceptedRomanVariants].map(normalized);
      correct = accepted.includes(normalized(selected));
    } else if (kind === "arrange") {
      correct = arranged.join(" ") === sentenceTokens.join(" ");
    } else {
      correct = selected === "remembered";
    }
    setResult(correct ? "correct" : "incorrect");
    if (correct) setCorrectCount((value) => value + 1);
    await reviewWord(item.id, correct ? 4 : 1, correct);
  };

  const next = async () => {
    setSelected("");
    setResult(null);
    setRevealed(false);
    setArranged([]);
    if (phase === "intro") {
      if (index + 1 < lesson.items.length) setIndex(index + 1);
      else {
        setIndex(0);
        setPhase("exercise");
      }
      return;
    }
    if (index + 1 < totalExercises) {
      setIndex(index + 1);
      return;
    }
    if (!finished) {
      const accuracy = Math.round((correctCount / totalExercises) * 100);
      await completeLesson(lesson.id, lesson.itemIds, accuracy, 20 + correctCount * 2);
      setFinished(true);
    }
    setPhase("summary");
  };

  if (phase === "summary") {
    const accuracy = Math.round((correctCount / totalExercises) * 100);
    return (
      <main className="page flex min-h-dvh flex-col justify-center text-center">
        <div className="mx-auto mb-6 grid size-28 place-items-center rounded-full bg-[color-mix(in_srgb,var(--yellow)_28%,var(--surface))]">
          <span className="text-6xl">★</span>
        </div>
        <p className="eyebrow mb-2">Lesson complete</p>
        <h1 className="text-4xl font-black">Saras! Great work.</h1>
        <p className="mt-3 text-muted">You practiced {lesson.items.length} useful phrases.</p>
        <div className="my-8 grid grid-cols-3 gap-3">
          {[
            [`${accuracy}%`, "Accuracy"],
            [`+${20 + correctCount * 2}`, "XP"],
            [`${lesson.items.length}`, "Introduced"],
          ].map(([value, label]) => (
            <div className="card p-4" key={label}>
              <p className="text-xl font-black text-teal">{value}</p>
              <p className="mt-1 text-xs font-bold text-muted">{label}</p>
            </div>
          ))}
        </div>
        <Link href="/today" className="button-primary no-underline">
          Continue
        </Link>
        <button
          className="button-ghost mt-3"
          onClick={() => {
            setIndex(0);
            setCorrectCount(0);
            setFinished(false);
            setPhase("intro");
          }}
        >
          Repeat lesson
        </button>
      </main>
    );
  }

  return (
    <main className="page flex min-h-dvh flex-col pb-6">
      <header className="mb-7 flex items-center gap-3">
        <button
          className="grid size-11 place-items-center rounded-full"
          onClick={() => router.push("/learn")}
          aria-label="Leave lesson"
        >
          <ArrowLeft />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full rounded-full bg-brand" style={{ width: `${progress}%` }} />
        </div>
        <span className="flex items-center gap-1 text-sm font-black text-brand">
          <Heart size={19} fill="currentColor" /> ∞
        </span>
      </header>

      {phase === "intro" ? (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">New phrase {index + 1} of {lesson.items.length}</p>
          <h1 className="mt-2 text-2xl font-black">Listen and get familiar</h1>
          <div className="card my-auto p-6 text-center">
            <AudioButton
              text={item.gujarati}
              label={`Play ${item.english}`}
              src={item.audio.wordUrl}
              showSlow
            />
            {preferences.showGujarati && (
              <p className="gujarati mt-6 text-5xl font-black">{item.gujarati}</p>
            )}
            {preferences.showTransliteration && (
              <p className="mt-3 text-xl font-bold text-teal">{item.transliteration}</p>
            )}
            {preferences.showPronunciation && (
              <p className="mt-1 text-sm text-muted">Sounds like “{item.pronunciation}”</p>
            )}
            <p className="mt-6 text-lg font-black">{item.english}</p>
            <div className="mt-6 rounded-2xl bg-[var(--surface-2)] p-4 text-left text-sm leading-6">
              <p className="gujarati font-bold">{item.exampleGujarati}</p>
              <p className="text-muted">{item.exampleTransliteration}</p>
              <p>{item.exampleEnglish}</p>
            </div>
          </div>
          <button className="button-primary w-full" onClick={() => void next()}>
            Got it
          </button>
        </section>
      ) : (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">Practice {index + 1} of {totalExercises}</p>
          <h1 className="mt-2 text-2xl font-black">
            {kind === "meaning" && "What does this mean?"}
            {kind === "reverse" && "Choose the Gujarati phrase"}
            {kind === "listen" && "Listen and choose"}
            {kind === "match" && "Match the phrase"}
            {kind === "arrange" && "Build the sentence"}
            {kind === "flashcard" && "Do you remember this?"}
            {kind === "typing" && "Type it in Roman letters"}
          </h1>

          <div className="my-7 flex flex-1 flex-col justify-center">
            {kind === "listen" ? (
              <div className="mb-7 text-center">
                <AudioButton
                  text={item.gujarati}
                  label="Play listening question"
                  src={item.audio.wordUrl}
                  showSlow
                />
                {!revealed && (
                  <button className="button-ghost mt-2 w-full text-sm" onClick={() => setRevealed(true)}>
                    <Lightbulb size={17} /> Show pronunciation hint
                  </button>
                )}
                {revealed && <p className="mt-2 text-sm text-muted">{item.transliteration}</p>}
              </div>
            ) : kind === "reverse" ? (
              <p className="mb-7 text-center text-2xl font-black">{item.english}</p>
            ) : kind === "arrange" ? (
              <>
                <p className="mb-4 text-center font-bold">{item.exampleEnglish}</p>
                <div className="mb-5 min-h-16 rounded-2xl border border-dashed p-3" style={{ borderColor: "var(--border)" }}>
                  {arranged.map((token, tokenIndex) => (
                    <button
                      className="m-1 rounded-xl bg-teal px-3 py-2 font-bold text-white"
                      key={`${token}-${tokenIndex}`}
                      onClick={() => setArranged(arranged.filter((_, i) => i !== tokenIndex))}
                    >
                      {token}
                    </button>
                  ))}
                </div>
                <div className="text-center">
                  {shuffledTokens.map((token, tokenIndex) => (
                    <button
                      className="choice m-1 inline-block w-auto"
                      key={`${token}-${tokenIndex}`}
                      onClick={() => setArranged([...arranged, token])}
                    >
                      {token}
                    </button>
                  ))}
                </div>
              </>
            ) : kind === "flashcard" ? (
              <div className="card p-7 text-center">
                <p className="gujarati text-4xl font-black">{item.gujarati}</p>
                {revealed ? (
                  <div className="mt-5">
                    <p className="text-xl font-black">{item.english}</p>
                    <p className="text-muted">{item.transliteration}</p>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <button className="choice text-center" onClick={() => setSelected("forgot")}>Again</button>
                      <button className="choice choice-selected text-center" onClick={() => setSelected("remembered")}>Remembered</button>
                    </div>
                  </div>
                ) : (
                  <button className="button-secondary mt-7" onClick={() => setRevealed(true)}>
                    Reveal answer
                  </button>
                )}
              </div>
            ) : kind === "typing" ? (
              <>
                <p className="gujarati mb-6 text-center text-4xl font-black">{item.gujarati}</p>
                <input
                  className="field"
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                  placeholder="Type without a Gujarati keyboard"
                  autoCapitalize="none"
                  autoCorrect="off"
                />
                <p className="mt-3 text-xs leading-5 text-muted">
                  Common spelling variants are accepted. Diacritics are optional.
                </p>
              </>
            ) : (
              <>
                <p className="gujarati mb-7 text-center text-4xl font-black">
                  {item.gujarati}
                </p>
                <div className="grid gap-3">
                  {choices.map((choice) => (
                    <button
                      key={choice}
                      className={`choice ${selected === choice ? "choice-selected" : ""}`}
                      onClick={() => setSelected(choice)}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {result && (
            <div
              role="status"
              className={`mb-4 flex gap-3 rounded-2xl p-4 ${result === "correct" ? "bg-[color-mix(in_srgb,var(--teal)_14%,var(--surface))]" : "bg-[color-mix(in_srgb,var(--brand)_13%,var(--surface))]"}`}
            >
              {result === "correct" ? <Check className="text-teal" /> : <X className="text-brand" />}
              <div>
                <p className="font-black">{result === "correct" ? "Correct!" : "Not quite yet"}</p>
                <p className="text-sm text-muted">
                  {result === "correct"
                    ? "Nice recall. This phrase will return later."
                    : `The answer is ${kind === "reverse" ? item.gujarati : item.english}.`}
                </p>
              </div>
            </div>
          )}
          <button
            className="button-primary w-full disabled:opacity-50"
            disabled={
              !result &&
              ((kind === "arrange" && arranged.length === 0) ||
                (kind !== "arrange" && kind !== "flashcard" && !selected) ||
                (kind === "flashcard" && !selected))
            }
            onClick={() => (result ? void next() : void check())}
          >
            {result ? "Continue" : "Check answer"}
          </button>
        </section>
      )}
    </main>
  );
}
