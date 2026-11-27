"use client";

import Link from "next/link";
import { CheckCircle2, Flame, Play, RotateCcw } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AppRefreshButton } from "@/components/app-refresh-button";
import { PageHeader } from "@/components/page-header";
import { lessonsWithItems } from "@/content";
import { calculateStreak, localDateKey } from "@/lib/progress/date";
import { isDue } from "@/lib/srs/sm2";

export default function TodayPage() {
  const { ready, preferences, completions, vocabulary } = useApp();
  const today = localDateKey(new Date(), preferences.timezone);
  const todayCompletions = completions.filter((item) => item.localDate === today);
  const xpToday = todayCompletions.reduce((total, item) => total + item.xp, 0);
  const targetXp = Math.max(10, preferences.dailyMinutes * 2);
  const progress = Math.min(100, Math.round((xpToday / targetXp) * 100));
  const streak = calculateStreak(
    completions.map((item) => item.localDate),
    today,
  );
  const completedLessonIds = new Set(completions.map((item) => item.lessonId));
  const nextLesson = lessonsWithItems.find(
    (lesson) => !completedLessonIds.has(lesson.id),
  );
  const dueCount = vocabulary.filter((item) => isDue(item.schedule)).length;

  return (
    <main className="page">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat("en", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }).format(new Date())}
        title={`Kem cho${preferences.name ? `, ${preferences.name}` : ""}?`}
        action={
          <div className="flex items-center gap-2">
            <div className="flex h-10 items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--brand)_12%,var(--surface))] px-3 font-black text-brand">
              <Flame size={18} fill="currentColor" /> {streak}
            </div>
            <AppRefreshButton />
          </div>
        }
      />

      {!ready ? (
        <section className="card animate-pulse p-5" aria-label="Loading learning progress">
          <div className="mb-5 h-3 w-24 rounded-full bg-[var(--surface-2)]" />
          <div className="mb-3 h-8 w-3/4 rounded-xl bg-[var(--surface-2)]" />
          <div className="h-20 rounded-2xl bg-[var(--surface-2)]" />
        </section>
      ) : (
      <section className="card relative overflow-hidden p-5">
        <div className="absolute -right-7 -top-9 size-32 rounded-full bg-[color-mix(in_srgb,var(--yellow)_24%,transparent)]" />
        <div className="relative">
          <div className="mb-4 flex items-center justify-between">
            <p className="eyebrow">Today&apos;s goal</p>
            <span className="text-sm font-black">{xpToday}/{targetXp} XP</span>
          </div>
          <div className="mb-5 h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-teal transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
          {nextLesson ? (
            <>
              <p className="eyebrow mb-1">Up next</p>
              <h2 className="text-2xl font-black">{nextLesson.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                {nextLesson.description}
              </p>
              <p className="mt-4 text-xs font-bold text-muted">
                {nextLesson.items.length} phrases · ~{preferences.dailyMinutes} min
              </p>
              <Link
                className="button-primary mt-6 w-full no-underline"
                href={`/lesson/${nextLesson.id}`}
              >
                <Play size={20} fill="currentColor" />
                {todayCompletions.length ? "Continue learning" : "Start lesson"}
              </Link>
            </>
          ) : (
            <>
              <CheckCircle2 className="mb-3 text-teal" size={34} />
              <h2 className="text-2xl font-black">Path complete</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Keep your Gujarati fresh with a quick review.
              </p>
              <Link className="button-primary mt-6 w-full no-underline" href="/review">
                <RotateCcw size={19} /> Review vocabulary
              </Link>
            </>
          )}
        </div>
      </section>
      )}

      <section className="mt-4 flex items-center gap-4 rounded-2xl bg-[var(--surface-2)] p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--surface)] text-teal">
          <RotateCcw size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-black">Quick review</p>
          <p className="text-xs text-muted">
            {dueCount ? `${dueCount} words ready to practice` : "You’re caught up"}
          </p>
        </div>
        <Link className="text-sm font-black text-teal no-underline" href="/review">
          Review
        </Link>
      </section>
    </main>
  );
}
