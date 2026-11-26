"use client";

import Link from "next/link";
import { Check, LockKeyhole, Play } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { lessonsWithItems } from "@/content";

export default function LearnPage() {
  const { completions } = useApp();
  const completed = new Set(completions.map((item) => item.lessonId));
  const firstIncomplete = lessonsWithItems.findIndex((item) => !completed.has(item.id));

  return (
    <main className="page">
      <PageHeader
        eyebrow="Your learning path"
        title="Learn"
        action={
          <span className="rounded-full bg-[var(--surface-2)] px-3 py-2 text-xs font-black">
            {completed.size}/20
          </span>
        }
      />

      <div className="relative grid gap-4 before:absolute before:bottom-8 before:left-[1.65rem] before:top-8 before:w-1 before:rounded-full before:bg-[var(--border)]">
        {lessonsWithItems.map((lesson, index) => {
          const isComplete = completed.has(lesson.id);
          const available = index <= Math.max(firstIncomplete, 0) || isComplete;
          const unitChanged =
            index === 0 || lessonsWithItems[index - 1].unit !== lesson.unit;
          return (
            <div key={lesson.id}>
              {unitChanged && (
                <div className="relative z-10 mb-3 mt-4 inline-flex rounded-full bg-teal px-4 py-2 text-xs font-black text-white">
                  {lesson.unit}
                </div>
              )}
              <article className={`card relative z-10 ml-4 p-4 ${!available ? "opacity-55" : ""}`}>
                <div className="flex items-center gap-4">
                  <span
                    className="grid size-12 shrink-0 place-items-center rounded-2xl text-white"
                    style={{
                      background: isComplete
                        ? "var(--teal)"
                        : available
                          ? "var(--brand)"
                          : "var(--muted)",
                    }}
                  >
                    {isComplete ? (
                      <Check size={23} strokeWidth={3} />
                    ) : available ? (
                      <Play size={20} fill="currentColor" />
                    ) : (
                      <LockKeyhole size={19} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-muted">LESSON {lesson.order}</p>
                    <h2 className="mt-0.5 font-black">{lesson.title}</h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                      {lesson.description}
                    </p>
                  </div>
                </div>
                {available && (
                  <Link
                    href={`/lesson/${lesson.id}`}
                    className="mt-3 block rounded-xl bg-[var(--surface-2)] py-2.5 text-center text-sm font-black text-teal no-underline"
                  >
                    {isComplete ? "Practice again" : "Start lesson"}
                  </Link>
                )}
              </article>
            </div>
          );
        })}
      </div>
    </main>
  );
}
