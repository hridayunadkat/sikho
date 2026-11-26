"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Heart, Search, SlidersHorizontal } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { vocabularyById } from "@/content";
import { exportLearningData } from "@/lib/db/client-db";
import { isDue } from "@/lib/srs/sm2";
import type { LearningStatus } from "@/lib/types";

const filters: Array<"all" | LearningStatus | "favorites"> = [
  "all",
  "new",
  "learning",
  "familiar",
  "mastered",
  "favorites",
];

function download(name: string, value: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function VocabularyPage() {
  const { vocabulary, toggleFavorite } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const entries = useMemo(
    () =>
      vocabulary
        .map((progress) => ({ progress, item: vocabularyById.get(progress.vocabularyId) }))
        .filter(({ item }) => item)
        .filter(({ item, progress }) => {
          const haystack = `${item!.english} ${item!.gujarati} ${item!.transliteration}`.toLowerCase();
          const matchesQuery = haystack.includes(query.toLowerCase());
          const matchesFilter =
            filter === "all" ||
            (filter === "favorites" ? progress.favorite : progress.status === filter);
          return matchesQuery && matchesFilter;
        }),
    [filter, query, vocabulary],
  );
  const dueCount = vocabulary.filter((item) => isDue(item.schedule)).length;

  const exportJson = async () => {
    const data = await exportLearningData();
    if (data) download("vaato-progress.json", JSON.stringify(data, null, 2), "application/json");
  };
  const exportCsv = () => {
    const rows = [
      ["Gujarati", "Transliteration", "English", "Status", "Reviews", "Accuracy", "Next review"],
      ...entries.map(({ item, progress }) => [
        item!.gujarati,
        item!.transliteration,
        item!.english,
        progress.status,
        String(progress.reviewCount),
        progress.reviewCount
          ? `${Math.round((progress.correctCount / progress.reviewCount) * 100)}%`
          : "—",
        progress.schedule.dueAt,
      ]),
    ];
    download(
      "vaato-vocabulary.csv",
      rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n"),
      "text/csv",
    );
  };

  return (
    <main className="page">
      <PageHeader
        eyebrow={`${vocabulary.length} words & phrases`}
        title="My vocabulary"
        action={
          <button className="grid size-11 place-items-center rounded-full bg-[var(--surface-2)]" aria-label="Export options" onClick={() => void exportJson()}>
            <Download size={20} />
          </button>
        }
      />
      <div className="relative">
        <Search className="absolute left-3 top-3.5 text-muted" size={20} />
        <input
          className="field pl-11"
          placeholder="Search English, Gujarati, or phonetic"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="my-4 flex gap-2 overflow-x-auto pb-1">
        <span className="grid size-10 shrink-0 place-items-center text-muted">
          <SlidersHorizontal size={19} />
        </span>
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

      {vocabulary.length > 0 && (
        <div className="mb-5 grid grid-cols-2 gap-3">
          <Link href="/review?mode=due" className="card p-4 no-underline">
            <p className="text-2xl font-black text-brand">{dueCount}</p>
            <p className="mt-1 text-xs font-bold">Review due words</p>
          </Link>
          <Link href="/review?mode=difficult" className="card p-4 no-underline">
            <p className="text-2xl font-black text-teal">
              {vocabulary.filter((item) => item.mistakeCount > 0).length}
            </p>
            <p className="mt-1 text-xs font-bold">Practice difficult</p>
          </Link>
        </div>
      )}

      <div className="grid gap-3">
        {entries.map(({ item, progress }) => (
          <article className="card flex items-center gap-4 p-4" key={progress.vocabularyId}>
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
              <p className="gujarati text-xl font-black">{item!.gujarati}</p>
              <p className="text-sm font-bold text-teal">{item!.transliteration}</p>
              <p className="mt-1 text-sm text-muted">{item!.english}</p>
              <span className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[.65rem] font-black uppercase">
                {progress.status}
              </span>
            </Link>
            <button
              className="grid size-11 place-items-center rounded-full"
              aria-label={progress.favorite ? "Remove favorite" : "Add favorite"}
              onClick={() => void toggleFavorite(progress.vocabularyId)}
            >
              <Heart className={progress.favorite ? "text-brand" : "text-muted"} fill={progress.favorite ? "currentColor" : "none"} size={20} />
            </button>
          </article>
        ))}
      </div>
      {entries.length === 0 && (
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
    </main>
  );
}
