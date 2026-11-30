"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { requestedFlashcards } from "@/content/flashcards";
import { vocabularyById } from "@/content";
import { exportLearningData } from "@/lib/db/client-db";
import type { FlashcardProgress, LearningStatus } from "@/lib/types";

const filters = [
  "all",
  "new",
  "learning",
  "mastered",
  "starred",
] as const;

function download(name: string, value: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function VocabularyPage() {
  const {
    ready,
    ownerId,
    preferences,
    updatePreferences,
    vocabulary,
    reviewWord,
    toggleFavorite,
  } = useApp();
  const [activeTab, setActiveTab] = useState<"flashcards" | "vocab">(
    "flashcards",
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAddCard, setShowAddCard] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [grading, setGrading] =
    useState<NonNullable<FlashcardProgress["status"]> | null>(null);
  const dragStartRef = useRef<number | null>(null);
  const dragXRef = useRef(0);
  const didSwipeRef = useRef(false);
  const [gujarati, setGujarati] = useState("");
  const [transliteration, setTransliteration] = useState("");
  const [english, setEnglish] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflowY;
    const previousBodyOverflow = body.style.overflowY;
    const shouldLockScroll = activeTab === "flashcards" && !showAddCard;

    if (shouldLockScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
      root.style.overflowY = "hidden";
      body.style.overflowY = "hidden";
    }

    return () => {
      root.style.overflowY = previousRootOverflow;
      body.style.overflowY = previousBodyOverflow;
    };
  }, [activeTab, showAddCard]);

  const supplementalFlashcards = useMemo(
    () => [...requestedFlashcards, ...preferences.customFlashcards],
    [preferences.customFlashcards],
  );
  const learnedFlashcards = useMemo(
    () =>
      vocabulary.flatMap((progress) => {
        const item = vocabularyById.get(progress.vocabularyId);
        return item
          ? [
              {
                id: item.id,
                gujarati: item.gujarati,
                transliteration: item.transliteration,
                english: item.english,
                createdAt: progress.firstLearnedAt,
              },
            ]
          : [];
      }),
    [vocabulary],
  );
  const flashcards = useMemo(
    () => [...learnedFlashcards, ...supplementalFlashcards],
    [learnedFlashcards, supplementalFlashcards],
  );
  const currentCard = flashcards[cardIndex % Math.max(1, flashcards.length)];
  const currentVocabularyProgress = currentCard
    ? vocabulary.find(
        (progress) => progress.vocabularyId === currentCard.id,
      )
    : undefined;
  const currentCardProgress = currentVocabularyProgress
    ? {
        status:
          currentVocabularyProgress.status === "mastered"
            ? ("known" as const)
            : currentVocabularyProgress.status === "learning" ||
                currentVocabularyProgress.status === "familiar"
              ? ("learning" as const)
              : undefined,
        starred: currentVocabularyProgress.favorite,
      }
    : currentCard
      ? preferences.flashcardProgress[currentCard.id]
      : undefined;
  const flashcardFeedback = currentCardProgress?.starred
    ? "starred"
    : grading ?? currentCardProgress?.status;
  const flashcardFeedbackStyle = {
    borderColor:
      flashcardFeedback === "starred"
        ? "var(--yellow)"
        : flashcardFeedback === "known"
        ? "var(--teal)"
        : flashcardFeedback === "learning"
          ? "var(--brand)"
          : "var(--border)",
    borderWidth: flashcardFeedback ? "3px" : "1px",
    boxShadow:
      flashcardFeedback === "starred"
        ? "0 0 0 5px color-mix(in srgb, var(--yellow) 22%, transparent), var(--shadow)"
        : flashcardFeedback === "known"
        ? "0 0 0 5px color-mix(in srgb, var(--teal) 18%, transparent), var(--shadow)"
        : flashcardFeedback === "learning"
          ? "0 0 0 5px color-mix(in srgb, var(--brand) 20%, transparent), var(--shadow)"
          : "var(--shadow)",
  };
  const flashcardEntries = useMemo(
    () =>
      supplementalFlashcards.filter((card) => {
        const progress = preferences.flashcardProgress[card.id];
        const status: LearningStatus =
          progress?.status === "known"
            ? "mastered"
            : progress?.status === "learning"
              ? "learning"
              : "new";
        const haystack =
          `${card.english} ${card.gujarati} ${card.transliteration}`.toLowerCase();
        const matchesQuery = haystack.includes(query.toLowerCase());
        const matchesFilter =
          filter === "all" ||
          (filter === "starred" ? progress?.starred : status === filter);
        return matchesQuery && matchesFilter;
      }),
    [filter, preferences.flashcardProgress, query, supplementalFlashcards],
  );
  const entries = useMemo(
    () =>
      vocabulary
        .map((progress) => ({ progress, item: vocabularyById.get(progress.vocabularyId) }))
        .filter(({ item }) => item)
        .filter(({ item, progress }) => {
          const haystack = `${item!.english} ${item!.gujarati} ${item!.transliteration}`.toLowerCase();
          const matchesQuery = haystack.includes(query.toLowerCase());
          const status =
            progress.status === "familiar" ? "learning" : progress.status;
          const matchesFilter =
            filter === "all" ||
            (filter === "starred" ? progress.favorite : status === filter);
          return matchesQuery && matchesFilter;
        }),
    [filter, query, vocabulary],
  );

  const moveCard = (amount: number) => {
    setCardIndex((current) => {
      const next = current + amount;
      return (next + flashcards.length) % flashcards.length;
    });
    setCardFlipped(false);
    dragXRef.current = 0;
    setDragX(0);
  };

  const gradeFlashcard = async (
    status: NonNullable<FlashcardProgress["status"]>,
  ) => {
    if (!ready || !currentCard || grading) return;
    const direction = status === "known" ? 1 : -1;
    const existingProgress = preferences.flashcardProgress[currentCard.id];
    setDragging(false);
    setGrading(status);
    dragXRef.current = direction * 480;
    setDragX(direction * 480);
    const save = currentVocabularyProgress
      ? reviewWord(
          currentCard.id,
          status === "known" ? 4 : 1,
          status === "known",
        )
      : updatePreferences({
          flashcardProgress: {
            ...preferences.flashcardProgress,
            [currentCard.id]: {
              status,
              starred: existingProgress?.starred ?? false,
              updatedAt: new Date().toISOString(),
            },
          },
        });
    try {
      await Promise.all([
        save,
        new Promise<void>((resolve) => window.setTimeout(resolve, 340)),
      ]);
      moveCard(1);
    } catch {
      dragXRef.current = 0;
      setDragX(0);
    } finally {
      setGrading(null);
    }
  };

  const toggleFlashcardStar = async (cardId: string) => {
    if (!ready) return;
    if (vocabulary.some((progress) => progress.vocabularyId === cardId)) {
      await toggleFavorite(cardId);
      return;
    }
    const progress = preferences.flashcardProgress[cardId];
    await updatePreferences({
      flashcardProgress: {
        ...preferences.flashcardProgress,
        [cardId]: {
          ...progress,
          starred: !progress?.starred,
          updatedAt: new Date().toISOString(),
        },
      },
    });
  };

  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!ready || grading) return;
    dragStartRef.current = event.clientX;
    didSwipeRef.current = false;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const continueDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragStartRef.current === null) return;
    const next = Math.max(
      -140,
      Math.min(140, event.clientX - dragStartRef.current),
    );
    dragXRef.current = next;
    setDragX(next);
  };

  const finishDrag = () => {
    const distance = dragXRef.current;
    const swiped = Math.abs(distance) >= 70;
    dragStartRef.current = null;
    setDragging(false);
    if (swiped) {
      didSwipeRef.current = true;
      void gradeFlashcard(distance > 0 ? "known" : "learning");
    } else {
      dragXRef.current = 0;
      setDragX(0);
    }
  };

  const cancelDrag = () => {
    dragStartRef.current = null;
    dragXRef.current = 0;
    setDragging(false);
    setDragX(0);
  };

  const addFlashcard = async () => {
    if (!transliteration.trim() || !english.trim()) return;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `custom-${Date.now()}`;
    await updatePreferences({
      customFlashcards: [
        ...preferences.customFlashcards,
        {
          id,
          gujarati: gujarati.trim(),
          transliteration: transliteration.trim(),
          english: english.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setGujarati("");
    setTransliteration("");
    setEnglish("");
    setShowAddCard(false);
    setCardIndex(flashcards.length);
    setCardFlipped(false);
  };

  const removeCurrentCard = async () => {
    if (!currentCard || !preferences.customFlashcards.some((card) => card.id === currentCard.id)) {
      return;
    }
    const nextProgress = { ...preferences.flashcardProgress };
    delete nextProgress[currentCard.id];
    await updatePreferences({
      customFlashcards: preferences.customFlashcards.filter(
        (card) => card.id !== currentCard.id,
      ),
      flashcardProgress: nextProgress,
    });
    setCardIndex((current) => Math.max(0, current - 1));
    setCardFlipped(false);
  };

  const exportJson = async () => {
    const data = await exportLearningData(ownerId ?? "guest");
    if (data) download("sikho-progress.json", JSON.stringify(data, null, 2), "application/json");
  };
  const exportCsv = () => {
    const rows = [
      ["Gujarati", "Transliteration", "English", "Status", "Reviews", "Accuracy", "Next review"],
      ...flashcardEntries.map((card) => [
        card.gujarati,
        card.transliteration,
        card.english,
        preferences.flashcardProgress[card.id]?.status ?? "new",
        "—",
        "—",
        "—",
      ]),
      ...entries.map(({ item, progress }) => [
        item!.gujarati,
        item!.transliteration,
        item!.english,
        progress.status === "familiar" ? "learning" : progress.status,
        String(progress.reviewCount),
        progress.reviewCount
          ? `${Math.round((progress.correctCount / progress.reviewCount) * 100)}%`
          : "—",
        progress.schedule.dueAt,
      ]),
    ];
    download(
      "sikho-vocabulary.csv",
      rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n"),
      "text/csv",
    );
  };

  return (
    <main className="page">
      <PageHeader
        eyebrow={`${flashcards.length} flashcards · ${vocabulary.length} learned in lessons`}
        title="Vocabulary"
        action={
          <div className="flex gap-2">
            {activeTab === "flashcards" && (
              <button
                className="grid size-11 place-items-center rounded-full bg-[var(--surface-2)]"
                aria-label="Add flashcard"
                onClick={() => setShowAddCard((value) => !value)}
              >
                {showAddCard ? <X size={20} /> : <Plus size={20} />}
              </button>
            )}
            <button className="grid size-11 place-items-center rounded-full bg-[var(--surface-2)]" aria-label="Export learning data" onClick={() => void exportJson()}>
              <Download size={20} />
            </button>
          </div>
        }
      />
      <div
        className="card mb-5 grid grid-cols-2 gap-1 p-1"
        role="tablist"
        aria-label="Vocabulary sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "flashcards"}
          className={`min-h-11 rounded-[1.1rem] px-4 text-sm font-black ${
            activeTab === "flashcards"
              ? "bg-teal text-white"
              : "text-muted"
          }`}
          onClick={() => setActiveTab("flashcards")}
        >
          Flashcards
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "vocab"}
          className={`min-h-11 rounded-[1.1rem] px-4 text-sm font-black ${
            activeTab === "vocab" ? "bg-teal text-white" : "text-muted"
          }`}
          onClick={() => {
            setActiveTab("vocab");
            setShowAddCard(false);
          }}
        >
          Vocab
        </button>
      </div>
      {activeTab === "flashcards" && (
        <>
      {showAddCard && (
        <form
          className="card mb-5 grid gap-4 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void addFlashcard();
          }}
        >
          <div>
            <p className="eyebrow">New flashcard</p>
            <h2 className="mt-1 text-xl font-black">Add your own phrase</h2>
          </div>
          <label className="grid gap-2 text-sm font-bold">
            Gujarati script <span className="font-normal text-muted">(optional)</span>
            <input
              className="field gujarati"
              value={gujarati}
              onChange={(event) => setGujarati(event.target.value)}
              placeholder="ગુજરાતી"
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Phonetic Gujarati
            <input
              className="field"
              value={transliteration}
              onChange={(event) => setTransliteration(event.target.value)}
              placeholder="huṁ majāmāṁ chuṁ"
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            English meaning
            <input
              className="field"
              value={english}
              onChange={(event) => setEnglish(event.target.value)}
              placeholder="I am fine"
              required
            />
          </label>
          <button className="button-primary w-full" type="submit">
            <Plus size={18} /> Add flashcard
          </button>
        </form>
      )}

      {currentCard && (
        <section className="mb-16">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="eyebrow">Flashcards</p>
              <h2 className="text-xl font-black">Daily phrases</h2>
            </div>
            <span className="text-xs font-bold text-muted">
              {cardIndex + 1} / {flashcards.length}
            </span>
          </div>
          <div
            key={currentCard.id}
            data-testid="flashcard-shell"
            className={`flashcard-enter relative block min-h-64 w-full overflow-visible border-0 bg-transparent p-0 text-center ${
              grading ? "flashcard-grading" : ""
            }`}
            style={{
              perspective: "1100px",
              transform: `translateX(${dragX}px) rotate(${dragX / 28}deg) scale(${grading ? 0.96 : 1})`,
              transition: dragging
                ? "none"
                : "transform 340ms cubic-bezier(.22,1,.36,1)",
            }}
          >
          <button
            type="button"
            data-testid="flashcard"
            className="relative block min-h-64 w-full overflow-visible border-0 bg-transparent p-0 text-center"
            style={{
              touchAction: "pan-y",
              perspective: "1100px",
            }}
            onPointerDown={startDrag}
            onPointerMove={continueDrag}
            onPointerUp={finishDrag}
            onPointerCancel={cancelDrag}
            disabled={!ready || Boolean(grading)}
            onClick={() => {
              if (didSwipeRef.current) {
                didSwipeRef.current = false;
                return;
              }
              setCardFlipped((value) => !value);
            }}
            aria-label={cardFlipped ? "Show Gujarati phrase" : "Reveal English meaning"}
          >
            <span
              className="absolute left-4 top-4 z-20 rounded-full bg-brand px-3 py-1 text-xs font-black text-white"
              style={{
                opacity:
                  grading === "learning" ? 1 : Math.max(0, -dragX / 70),
              }}
            >
              STILL LEARNING
            </span>
            <span
              className="absolute right-16 top-4 z-20 rounded-full bg-teal px-3 py-1 text-xs font-black text-white"
              style={{
                opacity: grading === "known" ? 1 : Math.max(0, dragX / 70),
              }}
            >
              KNOWN ✓
            </span>
            <span
              data-testid="flashcard-flipper"
              className="relative block min-h-64 w-full"
              style={{
                transformStyle: "preserve-3d",
                transform: `rotateX(${cardFlipped ? 180 : 0}deg)`,
                transition: "transform 560ms cubic-bezier(.2,.75,.25,1)",
              }}
            >
              <span
                data-testid="flashcard-front"
                className="card absolute inset-0 flex flex-col items-center justify-center overflow-hidden p-7"
                aria-hidden={cardFlipped}
                style={{
                  ...flashcardFeedbackStyle,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateX(0deg)",
                }}
              >
                <p className="eyebrow">Spoken Gujarati</p>
                <p className="mt-4 text-3xl font-black text-teal">
                  {currentCard.transliteration}
                </p>
                {currentCard.gujarati && (
                  <p className="gujarati mt-3 text-lg font-bold text-muted">
                    {currentCard.gujarati}
                  </p>
                )}
                <span className="mt-6 flex items-center gap-2 text-xs font-bold text-muted">
                  <RotateCcw size={15} /> Tap to flip
                </span>
              </span>
              <span
                data-testid="flashcard-back"
                className="card absolute inset-0 flex flex-col items-center justify-center overflow-hidden p-7"
                aria-hidden={!cardFlipped}
                style={{
                  ...flashcardFeedbackStyle,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateX(180deg)",
                }}
              >
                <p className="eyebrow">English</p>
                <p className="mt-4 text-2xl font-black">{currentCard.english}</p>
                <span className="mt-6 flex items-center gap-2 text-xs font-bold text-muted">
                  <RotateCcw size={15} /> Tap to flip back
                </span>
              </span>
            </span>
          </button>
          <button
            type="button"
            data-testid="flashcard-star"
            className="absolute right-3 top-3 z-30 grid size-11 place-items-center rounded-full bg-[var(--surface)]"
            aria-label={currentCardProgress?.starred ? "Remove star" : "Add star"}
            disabled={!ready}
            onClick={() => void toggleFlashcardStar(currentCard.id)}
          >
            <Star
              className={currentCardProgress?.starred ? "text-yellow" : "text-muted"}
              fill={currentCardProgress?.starred ? "currentColor" : "none"}
              size={22}
            />
          </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              className="button-secondary px-3"
              disabled={!ready || Boolean(grading)}
              onClick={() => void gradeFlashcard("learning")}
            >
              <Star size={18} /> Still learning
            </button>
            <button
              type="button"
              className="button-primary px-3"
              disabled={!ready || Boolean(grading)}
              onClick={() => void gradeFlashcard("known")}
            >
              <Check size={18} /> Known
            </button>
          </div>
          <p className="mt-3 text-center text-xs font-bold text-muted">
            Swipe left for still learning · swipe right when known
          </p>
          <div className="mt-3 grid grid-cols-[3rem_1fr_3rem] items-center gap-3">
            <button
              type="button"
              className="grid size-12 place-items-center rounded-full bg-[var(--surface-2)]"
              onClick={() => moveCard(-1)}
              aria-label="Previous flashcard"
            >
              <ChevronLeft />
            </button>
            {preferences.customFlashcards.some((card) => card.id === currentCard.id) ? (
              <button
                type="button"
                className="button-ghost min-h-12 text-brand"
                onClick={() => void removeCurrentCard()}
              >
                <Trash2 size={17} /> Delete custom card
              </button>
            ) : currentVocabularyProgress ? (
              <p className="text-center text-xs leading-5 text-muted">
                Learned in lesson ·{" "}
                {currentVocabularyProgress.status === "familiar"
                  ? "learning"
                  : currentVocabularyProgress.status}
              </p>
            ) : (
              <p className="text-center text-xs leading-5 text-muted">
                Requested phrase · needs native review
              </p>
            )}
            <button
              type="button"
              className="grid size-12 place-items-center rounded-full bg-[var(--surface-2)]"
              onClick={() => moveCard(1)}
              aria-label="Next flashcard"
            >
              <ChevronRight />
            </button>
          </div>
        </section>
      )}
        </>
      )}
      {activeTab === "vocab" && (
        <>
      <p className="eyebrow mb-3">Learned in lessons</p>
      <div>
        <input
          className="field"
          placeholder="Search English, Gujarati, or phonetic"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="my-4 flex gap-2 overflow-x-auto pb-1">
        {filters.map((value) => (
          <button
            key={value}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-black capitalize ${filter === value ? "bg-teal text-white" : "bg-[var(--surface-2)]"}`}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="grid gap-3">
        {flashcardEntries.map((card) => {
          const progress = preferences.flashcardProgress[card.id];
          const status =
            progress?.status === "known"
              ? "Known"
              : progress?.status === "learning"
                ? "Still learning"
                : "New";
          return (
            <article className="card relative flex items-center gap-4 p-4" key={card.id}>
              <div className="min-w-0 flex-1 pr-12">
                <p className="text-lg font-black text-teal">
                  {card.transliteration}
                </p>
                {card.gujarati && (
                  <p className="gujarati mt-1 text-sm font-bold text-muted">
                    {card.gujarati}
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">{card.english}</p>
                <span className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[.65rem] font-black uppercase">
                  {status}
                </span>
              </div>
              <button
                type="button"
                className="absolute right-3 top-3 grid size-11 place-items-center rounded-full"
                aria-label={progress?.starred ? "Remove star" : "Add star"}
                onClick={() => void toggleFlashcardStar(card.id)}
              >
                <Star
                  className={progress?.starred ? "text-yellow" : "text-muted"}
                  fill={progress?.starred ? "currentColor" : "none"}
                  size={20}
                />
              </button>
            </article>
          );
        })}
        {entries.map(({ item, progress }) => (
          <article className="card relative flex items-center gap-4 p-4 pr-16" key={progress.vocabularyId}>
            <input
              type="checkbox"
              aria-label={`Select ${item!.english} for custom practice`}
              checked={selectedIds.includes(progress.vocabularyId)}
              onChange={(event) =>
                setSelectedIds((current) =>
                  event.target.checked
                    ? [...current, progress.vocabularyId]
                    : current.filter((id) => id !== progress.vocabularyId),
                )
              }
            />
            <Link href={`/vocabulary/${item!.id}`} className="min-w-0 flex-1 no-underline">
              <p className="text-lg font-black text-teal">{item!.transliteration}</p>
              <p className="gujarati mt-1 text-sm font-bold text-muted">{item!.gujarati}</p>
              <p className="mt-1 text-sm text-muted">{item!.english}</p>
              <span className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[.65rem] font-black uppercase">
                {progress.status === "familiar" ? "learning" : progress.status}
              </span>
            </Link>
            <button
              className="absolute right-3 top-3 grid size-11 place-items-center rounded-full"
              aria-label={progress.favorite ? "Remove star" : "Add star"}
              onClick={() => void toggleFavorite(progress.vocabularyId)}
            >
              <Star className={progress.favorite ? "text-yellow" : "text-muted"} fill={progress.favorite ? "currentColor" : "none"} size={20} />
            </button>
          </article>
        ))}
      </div>
      {entries.length === 0 && flashcardEntries.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-xl font-black">No words here yet</p>
          <p className="mt-2 text-sm text-muted">Complete a lesson to grow your collection.</p>
          <Link href="/learn" className="button-primary mt-6 no-underline">Browse lessons</Link>
        </div>
      )}
      {vocabulary.length > 0 && (
        <div className="mt-6 grid gap-3">
          {selectedIds.length > 0 && (
            <Link
              className="button-primary no-underline"
              href={`/review?mode=selected&ids=${encodeURIComponent(selectedIds.join(","))}`}
            >
              Practice {selectedIds.length} selected
            </Link>
          )}
          <button className="button-secondary w-full" onClick={exportCsv}>
            <Download size={18} /> Export filtered list as CSV
          </button>
        </div>
      )}
        </>
      )}
    </main>
  );
}
