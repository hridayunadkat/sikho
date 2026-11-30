"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Heart,
  Lightbulb,
  MessageCircle,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AudioButton } from "@/components/audio-button";
import {
  curriculum,
  vocabularyById,
  type Activity,
  type Lesson,
  type VocabularyItem,
} from "@/content";

type LessonWithItems = Lesson & { items: VocabularyItem[] };
type Phase = "intro" | "drill" | "dialogue" | "roleplay" | "summary";
type Result = "correct" | "incorrect" | null;

const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function optionsFor(item: VocabularyItem, answer: string, index: number) {
  const field = answer === item.gujarati ? "gujarati" : "english";
  const pool = curriculum.items.filter(
    (candidate) => candidate.id !== item.id && candidate[field] !== answer,
  );
  const start = (index * 7) % Math.max(1, pool.length);
  const distractors: string[] = [];
  for (let offset = 0; offset < pool.length && distractors.length < 3; offset += 1) {
    const value = pool[(start + offset) % pool.length][field];
    if (!distractors.includes(value)) distractors.push(value);
  }
  return [...distractors, answer].sort((a, b) =>
    ((a.charCodeAt(0) + index) % 7) - ((b.charCodeAt(0) + index) % 7)
  );
}

function phoneticFor(value: string) {
  const commonPhrases: Record<string, string> = {
    "મને ફરી કહેશો?": "mane fari kahesho?",
    "મને ખબર નથી.": "mane khabar nathi.",
  };
  if (commonPhrases[value]) return commonPhrases[value];
  const match = curriculum.items.find(
    (candidate) =>
      candidate.gujarati === value || candidate.exampleGujarati === value,
  );
  if (!match) return null;
  return match.gujarati === value
    ? match.transliteration
    : match.exampleTransliteration;
}

const drillKinds = new Set<Activity["kind"]>([
  "meaning",
  "reverse",
  "listen",
  "arrange",
  "typing",
]);

export function LessonPlayer({ lesson }: { lesson: LessonWithItems }) {
  const router = useRouter();
  const {
    ready,
    preferences,
    vocabulary,
    introduceWords,
    reviewWord,
    completeLesson,
    toggleFavorite,
  } = useApp();
  const [phase, setPhase] = useState<Phase>("intro");
  const [introIndex, setIntroIndex] = useState(0);
  const [introFlipped, setIntroFlipped] = useState(false);
  const [introGrading, setIntroGrading] = useState<
    "learning" | "known" | null
  >(null);
  const [activityIndex, setActivityIndex] = useState(0);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [arranged, setArranged] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [scoredCount, setScoredCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const drillActivities = useMemo(
    () => lesson.activities.filter((activity) => drillKinds.has(activity.kind)),
    [lesson.activities],
  );
  const activity = drillActivities[activityIndex] ?? drillActivities[0];
  const activityItem = activity?.itemId
    ? vocabularyById.get(activity.itemId)
    : undefined;
  const item: VocabularyItem =
    phase === "intro"
      ? lesson.items[introIndex % lesson.items.length]
      : activityItem ?? lesson.items[0];
  const introProgress = vocabulary.find(
    (progress) => progress.vocabularyId === item.id,
  );
  const introFeedback = introProgress?.favorite
    ? "starred"
    : introGrading ??
      (introProgress?.status === "mastered" ||
      introProgress?.status === "familiar"
        ? "known"
        : introProgress?.status === "learning"
          ? "learning"
          : null);
  const introCardStyle = {
    borderColor:
      introFeedback === "starred"
        ? "var(--yellow)"
        : introFeedback === "known"
          ? "var(--teal)"
          : introFeedback === "learning"
            ? "var(--brand)"
            : "var(--border)",
    borderWidth: introFeedback ? "3px" : "1px",
    boxShadow:
      introFeedback === "starred"
        ? "0 0 0 5px color-mix(in srgb, var(--yellow) 22%, transparent), var(--shadow)"
        : introFeedback === "known"
          ? "0 0 0 5px color-mix(in srgb, var(--teal) 18%, transparent), var(--shadow)"
          : introFeedback === "learning"
            ? "0 0 0 5px color-mix(in srgb, var(--brand) 20%, transparent), var(--shadow)"
            : "var(--shadow)",
  };
  const sentenceTokens = useMemo(
    () => item.exampleGujarati.replace(/[.,?!।]/g, "").split(/\s+/).filter(Boolean),
    [item.exampleGujarati],
  );
  const phoneticSentenceTokens = useMemo(
    () =>
      item.exampleTransliteration
        .replace(/[.,?!।]/g, "")
        .split(/\s+/)
        .filter(Boolean),
    [item.exampleTransliteration],
  );
  const shuffledTokenIndexes = useMemo(
    () =>
      sentenceTokens
        .map((_, index) => index)
        .sort((a, b) => ((sentenceTokens[a].charCodeAt(0) + a) % 7) - ((sentenceTokens[b].charCodeAt(0) + b) % 7)),
    [sentenceTokens],
  );
  const dialogueTurn = lesson.dialogue?.turns[dialogueIndex];
  const activityChoices = useMemo(() => {
    if (!activity) return [];
    return activity.options ?? optionsFor(item, activity.answer, activityIndex);
  }, [activity, activityIndex, item]);
  const activityPrompt = activity
    ? activity.prompt
        .replaceAll(item.gujarati, item.transliteration)
        .replaceAll(item.exampleGujarati, item.exampleTransliteration)
    : "";
  const dialogueChoices = useMemo(() => {
    if (!dialogueTurn) return [];
    return [dialogueTurn.gujarati, "મને ફરી કહેશો?", "મને ખબર નથી."].sort(
      (a, b) => (a.length % 3) - (b.length % 3),
    );
  }, [dialogueTurn]);

  useEffect(() => {
    void introduceWords(lesson.itemIds);
  }, [introduceWords, lesson.itemIds]);

  const resetAnswer = () => {
    setSelected("");
    setArranged([]);
    setRevealed(false);
    setResult(null);
  };

  const advanceIntro = () => {
    setIntroFlipped(false);
    if (introIndex + 1 < lesson.items.length) {
      setIntroIndex((value) => value + 1);
    } else {
      setIntroIndex(0);
      setPhase("drill");
    }
  };

  const gradeIntro = async (status: "learning" | "known") => {
    if (!ready || introGrading) return;
    setIntroGrading(status);
    try {
      await introduceWords([item.id]);
      await Promise.all([
        reviewWord(item.id, status === "known" ? 4 : 1, status === "known"),
        new Promise<void>((resolve) => window.setTimeout(resolve, 320)),
      ]);
      advanceIntro();
    } finally {
      setIntroGrading(null);
    }
  };

  const toggleIntroStar = async () => {
    if (!ready) return;
    await introduceWords([item.id]);
    await toggleFavorite(item.id);
  };

  const complete = async () => {
    if (!finished) {
      const accuracy = scoredCount
        ? Math.round((correctCount / scoredCount) * 100)
        : 100;
      await completeLesson(
        lesson.id,
        lesson.itemIds,
        accuracy,
        20 + correctCount * 2,
        {
          objectivesMet: accuracy >= 70 ? lesson.objectives : [],
          rolePlayScore: lesson.rolePlay ? accuracy : undefined,
        },
      );
      setFinished(true);
    }
    setPhase("summary");
  };

  const checkActivity = async () => {
    if (!activity) return;
    let correct = false;
    if (activity.kind === "typing") {
      const accepted = [
        activity.answer,
        item.transliteration,
        ...item.acceptedRomanVariants,
      ].map(normalized);
      correct = accepted.includes(normalized(selected));
    } else if (activity.kind === "arrange") {
      correct =
        arranged.map((index) => sentenceTokens[index]).join(" ") ===
        sentenceTokens.join(" ");
    } else {
      correct = selected === activity.answer;
    }
    setResult(correct ? "correct" : "incorrect");
    setScoredCount((value) => value + 1);
    if (correct) setCorrectCount((value) => value + 1);
    await reviewWord(item.id, correct ? 4 : 1, correct);
  };

  const continueAfterActivity = () => {
    resetAnswer();
    if (activityIndex + 1 < drillActivities.length) {
      setActivityIndex((value) => value + 1);
    } else if (lesson.dialogue) {
      setPhase("dialogue");
    } else if (lesson.rolePlay) {
      setPhase("roleplay");
    } else {
      void complete();
    }
  };

  const checkDialogue = () => {
    if (!dialogueTurn) return;
    const correct = selected === dialogueTurn.gujarati;
    setResult(correct ? "correct" : "incorrect");
    setScoredCount((value) => value + 1);
    if (correct) setCorrectCount((value) => value + 1);
  };

  const continueDialogue = () => {
    resetAnswer();
    if (!lesson.dialogue || dialogueIndex + 1 >= lesson.dialogue.turns.length) {
      if (lesson.rolePlay) setPhase("roleplay");
      else void complete();
      return;
    }
    setDialogueIndex((value) => value + 1);
  };

  const checkRolePlay = () => {
    const choice = lesson.rolePlay?.choices[Number(selected)];
    if (!choice) return;
    setResult(choice.correct ? "correct" : "incorrect");
    setScoredCount((value) => value + 1);
    if (choice.correct) setCorrectCount((value) => value + 1);
  };

  const progress =
    phase === "intro"
      ? ((introIndex + 1) / lesson.items.length) * 25
      : phase === "drill"
        ? 25 + ((activityIndex + 1) / Math.max(1, drillActivities.length)) * 35
        : phase === "dialogue"
          ? 60 + ((dialogueIndex + 1) / Math.max(1, lesson.dialogue?.turns.length ?? 1)) * 30
          : phase === "roleplay"
            ? 95
            : 100;

  if (phase === "summary") {
    const accuracy = scoredCount
      ? Math.round((correctCount / scoredCount) * 100)
      : 100;
    return (
      <main className="page flex min-h-dvh flex-col justify-center text-center">
        <div className="mx-auto mb-6 grid size-28 place-items-center rounded-full bg-[color-mix(in_srgb,var(--yellow)_28%,var(--surface))]">
          <span className="text-6xl">★</span>
        </div>
        <p className="eyebrow mb-2">Lesson complete</p>
        <h1 className="text-4xl font-black">Saras! Great work.</h1>
        <p className="mt-3 text-muted">
          You practiced {lesson.objectives[0].toLowerCase()}
        </p>
        <div className="my-8 grid grid-cols-3 gap-3">
          {[
            [`${accuracy}%`, "Accuracy"],
            [`+${20 + correctCount * 2}`, "XP"],
            [`${lesson.items.length}`, "Phrases"],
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
            setIntroIndex(0);
            setIntroFlipped(false);
            setIntroGrading(null);
            setActivityIndex(0);
            setDialogueIndex(0);
            setCorrectCount(0);
            setScoredCount(0);
            setFinished(false);
            resetAnswer();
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

      {phase === "intro" && (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">
            New phrase {introIndex + 1} of {lesson.items.length}
          </p>
          <h1 className="mt-2 text-2xl font-black">Learn this phrase</h1>
          <div className="my-auto">
            <div
              className="relative min-h-72 w-full"
              style={{ perspective: "1100px" }}
            >
              <button
                type="button"
                data-testid="lesson-flashcard"
                className="relative block min-h-72 w-full border-0 bg-transparent p-0 text-center"
                style={{ perspective: "1100px" }}
                aria-label={
                  introFlipped
                    ? "Show spoken Gujarati"
                    : "Reveal English meaning"
                }
                disabled={Boolean(introGrading)}
                onClick={() => setIntroFlipped((value) => !value)}
              >
                <span
                  data-testid="lesson-flashcard-flipper"
                  className="relative block min-h-72 w-full"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: `rotateX(${introFlipped ? 180 : 0}deg)`,
                    transition:
                      "transform 560ms cubic-bezier(.2,.75,.25,1)",
                  }}
                >
                  <span
                    className="card absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-7 pb-7 pt-20"
                    aria-hidden={introFlipped}
                    style={{
                      ...introCardStyle,
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateX(0deg)",
                    }}
                  >
                    <p className="eyebrow">Spoken Gujarati</p>
                    <p className="mt-4 text-3xl font-black text-teal">
                      {item.transliteration}
                    </p>
                    {preferences.showPronunciation && (
                      <p className="mt-2 text-sm text-muted">
                        Sounds like “{item.pronunciation}”
                      </p>
                    )}
                    <span className="mt-6 flex items-center gap-2 text-xs font-bold text-muted">
                      <RotateCcw size={15} /> Tap to flip
                    </span>
                  </span>
                  <span
                    className="card absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-7 pb-7 pt-20"
                    aria-hidden={!introFlipped}
                    style={{
                      ...introCardStyle,
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateX(180deg)",
                    }}
                  >
                    <p className="eyebrow">English</p>
                    <p className="mt-4 text-3xl font-black">{item.english}</p>
                    <p className="mt-5 text-sm font-bold text-teal">
                      {item.exampleTransliteration}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {item.exampleEnglish}
                    </p>
                    <span className="mt-6 flex items-center gap-2 text-xs font-bold text-muted">
                      <RotateCcw size={15} /> Tap to flip back
                    </span>
                  </span>
                </span>
              </button>
              <div className="absolute left-3 top-3 z-30">
                <AudioButton
                  text={item.gujarati}
                  label={`Play ${item.transliteration}`}
                  src={item.audio.wordUrl}
                  showSlow
                  autoPlay={preferences.autoPlayAudio}
                />
              </div>
              <button
                type="button"
                className="absolute right-3 top-3 z-30 grid size-11 place-items-center rounded-full bg-[var(--surface)]"
                aria-label={introProgress?.favorite ? "Remove star" : "Add star"}
                disabled={!ready}
                onClick={() => void toggleIntroStar()}
              >
                <Star
                  className={
                    introProgress?.favorite ? "text-yellow" : "text-muted"
                  }
                  fill={introProgress?.favorite ? "currentColor" : "none"}
                  size={22}
                />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                className="button-secondary px-3"
                disabled={!ready || Boolean(introGrading)}
                onClick={() => void gradeIntro("learning")}
              >
                <RotateCcw size={18} /> Still learning
              </button>
              <button
                type="button"
                className="button-primary px-3"
                disabled={!ready || Boolean(introGrading)}
                onClick={() => void gradeIntro("known")}
              >
                <Check size={18} /> Known
              </button>
            </div>
          </div>
        </section>
      )}

      {phase === "drill" && activity && (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">
            Practice {activityIndex + 1} of {drillActivities.length}
          </p>
          <h1 className="mt-2 text-2xl font-black">{activityPrompt}</h1>
          <div className="my-7 flex flex-1 flex-col justify-center">
            {activity.kind === "listen" && (
              <div className="mb-6 text-center">
                <AudioButton
                  text={item.gujarati}
                  label="Play listening question"
                  src={item.audio.wordUrl}
                  showSlow
                  autoPlay={preferences.autoPlayAudio}
                />
                <button
                  className="button-ghost mt-2 w-full text-sm"
                  onClick={() => setRevealed(true)}
                >
                  <Lightbulb size={17} /> Show hint
                </button>
                {revealed && (
                  <p className="mt-2 text-sm text-muted">{item.transliteration}</p>
                )}
              </div>
            )}
            {activity.kind === "typing" ? (
              <input
                className="field"
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
                placeholder="Type without a Gujarati keyboard"
                autoCapitalize="none"
                autoCorrect="off"
              />
            ) : activity.kind === "arrange" ? (
              <>
                <div className="mb-5 min-h-16 rounded-2xl border border-dashed p-3">
                  {arranged.map((tokenIndex) => (
                    <button
                      className="m-1 rounded-xl bg-teal px-3 py-2 font-bold text-white"
                      key={tokenIndex}
                      onClick={() =>
                        setArranged((values) =>
                          values.filter((value) => value !== tokenIndex),
                        )
                      }
                    >
                      <span className="block">
                        {phoneticSentenceTokens[tokenIndex] ??
                          sentenceTokens[tokenIndex]}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="text-center">
                  {shuffledTokenIndexes
                    .filter((tokenIndex) => !arranged.includes(tokenIndex))
                    .map((tokenIndex) => (
                      <button
                        className="choice m-1 inline-block w-auto"
                        key={tokenIndex}
                        onClick={() =>
                          setArranged((values) => [...values, tokenIndex])
                        }
                      >
                        <span className="block">
                          {phoneticSentenceTokens[tokenIndex] ??
                            sentenceTokens[tokenIndex]}
                        </span>
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <div className="grid gap-3">
                {activityChoices.map((choice) => {
                  const phonetic = phoneticFor(choice);
                  return (
                    <button
                      key={choice}
                      className={`choice ${selected === choice ? "choice-selected" : ""}`}
                      aria-pressed={selected === choice}
                      disabled={Boolean(result)}
                      onClick={() => setSelected(choice)}
                    >
                      <span className="block text-base font-black">
                        {phonetic ?? choice}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <Feedback
            result={result}
            answer={phoneticFor(activity.answer) ?? activity.answer}
          />
          <button
            className="button-primary w-full disabled:opacity-50"
            disabled={!result && !selected && arranged.length === 0}
            onClick={() =>
              result ? continueAfterActivity() : void checkActivity()
            }
          >
            {result ? "Continue" : "Check answer"}
          </button>
        </section>
      )}

      {phase === "dialogue" && dialogueTurn && (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">Guided conversation</p>
          <h1 className="mt-2 text-2xl font-black">
            {lesson.dialogue?.setting}
          </h1>
          <div className="my-7 flex flex-1 flex-col justify-center">
            <div
              className={`card p-5 ${dialogueTurn.speaker === "learner" ? "ml-8 border-2 border-teal" : "mr-8"}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-black uppercase text-muted">
                  <MessageCircle size={16} />
                  {dialogueTurn.speaker === "learner" ? "Your turn" : "Partner"}
                </span>
                <AudioButton
                  text={dialogueTurn.gujarati}
                  label="Play dialogue line"
                  src={dialogueTurn.audioUrl}
                  autoPlay={
                    preferences.autoPlayAudio &&
                    dialogueTurn.speaker === "partner"
                  }
                />
              </div>
              {dialogueTurn.speaker === "partner" && (
                <>
                  <p className="text-2xl font-black text-teal">
                    {dialogueTurn.transliteration}
                  </p>
                  <p className="mt-1 text-sm text-muted">{dialogueTurn.english}</p>
                </>
              )}
            </div>
            {dialogueTurn.speaker === "learner" && (
              <div className="mt-5 grid gap-3">
                {dialogueChoices.map((choice) => {
                  const phonetic =
                    choice === dialogueTurn.gujarati
                      ? dialogueTurn.transliteration
                      : phoneticFor(choice);
                  return (
                    <button
                      className={`choice ${selected === choice ? "choice-selected" : ""}`}
                      key={choice}
                      aria-pressed={selected === choice}
                      disabled={Boolean(result)}
                      onClick={() => setSelected(choice)}
                    >
                      <span className="block text-base font-black">
                        {phonetic ?? choice}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <Feedback
            result={result}
            answer={dialogueTurn.transliteration}
          />
          <button
            className="button-primary w-full disabled:opacity-50"
            disabled={dialogueTurn.speaker === "learner" && !selected}
            onClick={() => {
              if (dialogueTurn.speaker === "partner" || result) {
                continueDialogue();
              } else {
                checkDialogue();
              }
            }}
          >
            {dialogueTurn.speaker === "learner" && !result
              ? "Check response"
              : "Continue"}
          </button>
        </section>
      )}

      {phase === "roleplay" && lesson.rolePlay && (
        <section className="flex flex-1 flex-col">
          <p className="eyebrow">Unit role-play</p>
          <h1 className="mt-2 text-2xl font-black">{lesson.rolePlay.setting}</h1>
          <div className="my-6 rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="text-sm font-black">Your goals</p>
            <ul className="mt-2 list-inside list-disc text-sm leading-6 text-muted">
              {lesson.rolePlay.goals.map((goal) => <li key={goal}>{goal}</li>)}
            </ul>
          </div>
          <p className="mb-4 font-black">{lesson.rolePlay.prompt}</p>
          <div className="grid flex-1 content-center gap-3">
            {lesson.rolePlay.choices.map((choice, choiceIndex) => (
              <button
                className={`choice ${selected === String(choiceIndex) ? "choice-selected" : ""}`}
                key={choice.gujarati}
                aria-pressed={selected === String(choiceIndex)}
                disabled={Boolean(result)}
                onClick={() => setSelected(String(choiceIndex))}
              >
                <span className="block text-lg font-black text-teal">
                  {choice.transliteration}
                </span>
              </button>
            ))}
          </div>
          <Feedback
            result={result}
            answer={
              lesson.rolePlay.choices.find((choice) => choice.correct)
                ?.transliteration ??
              ""
            }
          />
          <button
            className="button-primary mt-5 w-full disabled:opacity-50"
            disabled={selected === ""}
            onClick={() => {
              if (result) void complete();
              else checkRolePlay();
            }}
          >
            {result ? "Finish lesson" : "Check response"}
          </button>
        </section>
      )}
    </main>
  );
}

function Feedback({ result, answer }: { result: Result; answer: string }) {
  if (!result) return null;
  return (
    <div
      role="status"
      className={`mb-4 flex gap-3 rounded-2xl p-4 ${
        result === "correct"
          ? "bg-[color-mix(in_srgb,var(--teal)_14%,var(--surface))]"
          : "bg-[color-mix(in_srgb,var(--brand)_13%,var(--surface))]"
      }`}
    >
      {result === "correct" ? (
        <Check className="text-teal" />
      ) : (
        <X className="text-brand" />
      )}
      <div>
        <p className="font-black">
          {result === "correct" ? "Correct!" : "Not quite yet"}
        </p>
        <p className="text-sm text-muted">
          {result === "correct" ? "Nice work—keep the exchange going." : `Try: ${answer}`}
        </p>
      </div>
    </div>
  );
}
