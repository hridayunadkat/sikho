"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronRight,
  LockKeyhole,
  MessageCircle,
  Play,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { curriculum, lessonsWithItems } from "@/content";

export default function LearnPage() {
  const { ready, completions } = useApp();
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const completed = new Set(completions.map((item) => item.lessonId));
  const firstIncomplete = lessonsWithItems.findIndex(
    (item) => !completed.has(item.id),
  );
  const currentLessonIndex =
    firstIncomplete === -1 ? lessonsWithItems.length - 1 : firstIncomplete;
  const currentUnit =
    curriculum.units.find((unit) =>
      unit.lessonIds.includes(lessonsWithItems[currentLessonIndex]?.id),
    ) ?? curriculum.units[0];
  const expandedUnitId = selectedUnitId ?? currentUnit.id;

  return (
    <main className="page">
      <PageHeader
        eyebrow="From phrases to conversations"
        title="Learn"
        action={
          <span className="rounded-full bg-[var(--surface-2)] px-3 py-2 text-xs font-black">
            {completed.size}/{lessonsWithItems.length}
          </span>
        }
      />

      <div className="grid gap-3">
        {curriculum.units.map((unit) => {
          const unitLessons = unit.lessonIds
            .map((lessonId) =>
              lessonsWithItems.find((lesson) => lesson.id === lessonId),
            )
            .filter((lesson): lesson is (typeof lessonsWithItems)[number] =>
              Boolean(lesson),
            );
          const completedInUnit = unitLessons.filter((lesson) =>
            completed.has(lesson.id),
          ).length;
          const expanded = expandedUnitId === unit.id;
          const unitAvailable = unitLessons.some(
            (lesson) =>
              lessonsWithItems.findIndex((entry) => entry.id === lesson.id) <=
              Math.max(currentLessonIndex, 0),
          );

          return (
            <section className="card overflow-hidden" key={unit.id}>
              <button
                type="button"
                className="flex w-full items-center gap-4 p-4 text-left"
                onClick={() =>
                  setSelectedUnitId(expanded ? "" : unit.id)
                }
              >
                <span
                  className="grid size-12 shrink-0 place-items-center rounded-2xl text-white"
                  style={{
                    background:
                      completedInUnit === unitLessons.length
                        ? "var(--teal)"
                        : unitAvailable
                          ? "var(--brand)"
                          : "var(--muted)",
                  }}
                >
                  {completedInUnit === unitLessons.length ? (
                    <Check size={23} strokeWidth={3} />
                  ) : unitAvailable ? (
                    <MessageCircle size={21} />
                  ) : (
                    <LockKeyhole size={19} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-[.65rem] font-black uppercase tracking-wider text-muted">
                    Unit {unit.order} · {completedInUnit}/{unitLessons.length}
                  </span>
                  <span className="mt-0.5 block font-black">{unit.title}</span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted">
                    {unit.outcome}
                  </span>
                </span>
                {expanded ? (
                  <ChevronDown className="text-muted" size={19} />
                ) : (
                  <ChevronRight className="text-muted" size={19} />
                )}
              </button>

              {expanded && (
                <div
                  className="grid gap-2 border-t p-3"
                  style={{ borderColor: "var(--border)" }}
                >
                  {unitLessons.map((lesson) => {
                    const lessonIndex = lessonsWithItems.findIndex(
                      (entry) => entry.id === lesson.id,
                    );
                    const isComplete = completed.has(lesson.id);
                    const available =
                      lessonIndex <= Math.max(currentLessonIndex, 0) ||
                      isComplete;
                    return (
                      <article
                        className={`rounded-2xl bg-[var(--surface-2)] p-3 ${
                          !available ? "opacity-55" : ""
                        }`}
                        key={lesson.id}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="grid size-9 shrink-0 place-items-center rounded-xl text-white"
                            style={{
                              background: isComplete
                                ? "var(--teal)"
                                : available
                                  ? "var(--brand)"
                                  : "var(--muted)",
                            }}
                          >
                            {isComplete ? (
                              <Check size={17} strokeWidth={3} />
                            ) : available ? (
                              <Play size={15} fill="currentColor" />
                            ) : (
                              <LockKeyhole size={15} />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[.65rem] font-black text-muted">
                              LESSON {lesson.order}
                            </p>
                            <h2 className="truncate text-sm font-black">
                              {lesson.title}
                            </h2>
                          </div>
                          {available && (
                            <Link
                              href={`/lesson/${lesson.id}`}
                              className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs font-black text-teal no-underline"
                            >
                              {isComplete ? "Practice" : "Start"}
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                  {!ready && (
                    <p className="p-2 text-center text-xs text-muted">
                      Loading your progress…
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
