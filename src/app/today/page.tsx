"use client";

import Link from "next/link";
import { BookOpen, Flame, Play, Sparkles, Trophy } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { AudioButton } from "@/components/audio-button";
import { PageHeader } from "@/components/page-header";
import { curriculum, lessonsWithItems } from "@/content";
import { calculateStreak, localDateKey } from "@/lib/progress/date";

export default function TodayPage() {
  const { preferences, completions, vocabulary } = useApp();
  const today = localDateKey(new Date(), preferences.timezone);
  const todayCompletions = completions.filter((item) => item.localDate === today);
  const xpToday = todayCompletions.reduce((total, item) => total + item.xp, 0);
  const targetXp = preferences.dailyMinutes * 2;
  const progress = Math.min(100, Math.round((xpToday / targetXp) * 100));
  const streak = calculateStreak(
    completions.map((item) => item.localDate),
    today,
  );
  const completedLessonIds = new Set(completions.map((item) => item.lessonId));
  const nextLesson =
    lessonsWithItems.find((lesson) => !completedLessonIds.has(lesson.id)) ??
    lessonsWithItems[0];
  const dayIndex =
    [...today].reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    curriculum.items.length;
  const wordOfDay = curriculum.items[dayIndex];
  const completedDates = new Set(completions.map((item) => item.localDate));
  const week = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - (6 - offset));
    return {
      key: localDateKey(date, preferences.timezone),
      label: new Intl.DateTimeFormat("en", {
        weekday: "narrow",
        timeZone: preferences.timezone,
      }).format(date),
    };
  });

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
          <div className="flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--brand)_12%,var(--surface))] px-3 py-2 font-black text-brand">
            <Flame size={19} fill="currentColor" /> {streak}
          </div>
        }
      />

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
          <h2 className="text-2xl font-black">{nextLesson.title}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{nextLesson.description}</p>
          <div className="mt-4 flex items-center gap-4 text-xs font-bold text-muted">
            <span>{nextLesson.items.length} new phrases</span>
            <span>·</span>
            <span>~{preferences.dailyMinutes} min</span>
          </div>
          <Link className="button-primary mt-6 w-full no-underline" href={`/lesson/${nextLesson.id}`}>
            <Play size={20} fill="currentColor" />
            {todayCompletions.length ? "Keep learning" : "Start today’s lesson"}
          </Link>
        </div>
      </section>

      <div className="my-5 grid grid-cols-3 gap-3">
        {[
          [Trophy, `${completions.reduce((sum, item) => sum + item.xp, 0)}`, "Total XP"],
          [BookOpen, `${vocabulary.length}`, "Introduced"],
          [
            Sparkles,
            `${vocabulary.filter((item) => item.status === "mastered").length}`,
            "Mastered",
          ],
        ].map(([Icon, value, label]) => {
          const StatIcon = Icon as typeof Trophy;
          return (
            <div className="card p-3 text-center" key={label as string}>
              <StatIcon className="mx-auto mb-2 text-teal" size={19} />
              <p className="font-black">{value as string}</p>
              <p className="mt-0.5 text-[.67rem] font-bold text-muted">{label as string}</p>
            </div>
          );
        })}
      </div>

      <section className="card mb-5 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-black">This week</h2>
          <span className="text-xs font-bold text-muted">Local time</span>
        </div>
        <div className="flex justify-between">
          {week.map((day) => {
            const active = completedDates.has(day.key);
            return (
              <div className="text-center" key={day.key}>
                <span className="mb-2 block text-[.65rem] font-black text-muted">{day.label}</span>
                <span
                  className="grid size-8 place-items-center rounded-full text-xs font-black"
                  style={{
                    background: active ? "var(--teal)" : "var(--surface-2)",
                    color: active ? "white" : "var(--muted)",
                  }}
                >
                  {active ? "✓" : "·"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="eyebrow mb-1">Word of the day</p>
            <h2 className="text-lg font-black">{wordOfDay.english}</h2>
          </div>
          <AudioButton
            text={wordOfDay.gujarati}
            label={`Play ${wordOfDay.english}`}
            src={wordOfDay.audio.wordUrl}
          />
        </div>
        {preferences.showGujarati && (
          <p className="gujarati text-4xl font-black">{wordOfDay.gujarati}</p>
        )}
        {preferences.showTransliteration && (
          <p className="mt-2 text-lg font-bold text-teal">{wordOfDay.transliteration}</p>
        )}
        {preferences.showPronunciation && (
          <p className="mt-1 text-sm text-muted">“{wordOfDay.pronunciation}”</p>
        )}
        <p className="mt-5 border-t pt-4 text-sm leading-6" style={{ borderColor: "var(--border)" }}>
          <span className="gujarati">{wordOfDay.exampleGujarati}</span>
          <span className="block text-muted">{wordOfDay.exampleEnglish}</span>
        </p>
      </section>
    </main>
  );
}
