"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AuthChangeEvent, Session, UserResponse } from "@supabase/supabase-js";
import {
  Bell,
  ChevronRight,
  Cloud,
  Download,
  Info,
  LogOut,
  Moon,
  Smartphone,
  Volume2,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PageHeader } from "@/components/page-header";
import { NotificationSettings } from "@/components/notification-settings";
import { exportLearningData } from "@/lib/db/client-db";
import { createClient } from "@/lib/supabase/client";

const buildTimestamp = process.env.NEXT_PUBLIC_BUILD_TIMESTAMP ?? "";
const buildDate = new Date(buildTimestamp);
const formattedBuildTimestamp = Number.isNaN(buildDate.getTime())
  ? "Build time unavailable"
  : new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(buildDate);

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-7 w-12 rounded-full transition-colors"
      style={{ background: checked ? "var(--teal)" : "var(--border)" }}
    >
      <span
        className="absolute top-1 size-5 rounded-full bg-white shadow transition-transform"
        style={{ left: checked ? "1.55rem" : ".25rem" }}
      />
    </button>
  );
}

function downloadJson(value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "sikho-progress.json";
  link.click();
  URL.revokeObjectURL(url);
}

function AccountCard({ name }: { name: string }) {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(!configured);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }: UserResponse) => {
      setEmail(data.user?.email ?? null);
      setReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
      setEmail(session?.user.email ?? null);
      setReady(true);
      },
    );
    return () => subscription.unsubscribe();
  }, [configured]);

  return (
    <section className="card mb-4 p-5">
      <div className="flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand text-xl font-black text-white">
          {(name || email || "G").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-black">
            {email ? name || "Gujarati learner" : name || "Guest learner"}
          </h2>
          <p className="truncate text-sm text-muted">
            {!ready
              ? "Checking account…"
              : email
                ? `${email} · Progress sync enabled`
                : "Data is currently stored on this device."}
          </p>
        </div>
      </div>
      {email ? (
        <button
          type="button"
          className="button-secondary mt-5 w-full"
          onClick={() => void createClient().auth.signOut()}
        >
          <LogOut size={19} /> Sign out
        </button>
      ) : (
        <Link href="/auth" className="button-secondary mt-5 w-full no-underline">
          <Cloud size={19} /> Sign in to back up progress
        </Link>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { ownerId, preferences, updatePreferences, vocabulary, completions } = useApp();
  const completedLessons = new Set(
    completions.map((completion) => completion.lessonId),
  ).size;
  const totalXp = completions.reduce(
    (total, completion) => total + completion.xp,
    0,
  );

  return (
    <main className="page">
      <PageHeader eyebrow="Preferences & backup" title="Profile" />

      <AccountCard name={preferences.name} />

      <section className="card mb-4 overflow-hidden">
        <div className="flex items-center gap-3 border-b p-4" style={{ borderColor: "var(--border)" }}>
          <Smartphone className="text-teal" size={20} />
          <div className="flex-1">
            <p className="font-black">Install on iPhone</p>
            <p className="text-xs text-muted">Open in Safari → Share → Add to Home Screen</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <Moon className="text-teal" size={20} />
          <label className="flex-1 font-black" htmlFor="theme">Appearance</label>
          <select
            id="theme"
            className="rounded-xl border bg-[var(--surface)] px-3 py-2 text-sm font-bold"
            style={{ borderColor: "var(--border)" }}
            value={preferences.theme}
            onChange={(event) => void updatePreferences({ theme: event.target.value as typeof preferences.theme })}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </section>

      <section className="card mb-4 p-5">
        <div className="mb-5 flex items-center gap-3">
          <Volume2 className="text-teal" size={21} />
          <h2 className="font-black">Word display</h2>
        </div>
        {[
          ["Phonetic spelling (recommended)", "showTransliteration"],
          ["Gujarati script", "showGujarati"],
          ["English pronunciation guide", "showPronunciation"],
          ["Auto-play after answers", "autoPlayAudio"],
          ["App icon practice badge", "appBadgeEnabled"],
        ].map(([label, key]) => (
          <div className="mb-4 flex items-center justify-between gap-4 last:mb-0" key={key}>
            <span className="text-sm font-bold">{label}</span>
            <Toggle
              label={label}
              checked={Boolean(preferences[key as keyof typeof preferences])}
              onChange={(checked) => void updatePreferences({ [key]: checked })}
            />
          </div>
        ))}
      </section>

      <section className="card mb-4 p-5">
        <div className="mb-5 flex items-center gap-3">
          <Bell className="text-teal" size={21} />
          <h2 className="font-black">Reminders</h2>
        </div>
        <NotificationSettings />
      </section>

      <section className="card mb-4 p-5">
        <p className="eyebrow mb-4">Learning data</p>
        <div className="mb-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-[var(--surface-2)] p-3">
            <p className="text-xl font-black">{totalXp}</p>
            <p className="text-xs text-muted">Total XP</p>
          </div>
          <div className="rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="text-xl font-black">{vocabulary.length}</p>
            <p className="text-xs text-muted">Words introduced</p>
          </div>
          <div className="rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="text-xl font-black">{completedLessons}</p>
            <p className="text-xs text-muted">Lessons completed</p>
          </div>
        </div>
        <button
          className="button-secondary w-full"
          onClick={async () => {
            const data = await exportLearningData(ownerId ?? "guest");
            if (data) downloadJson(data);
          }}
        >
          <Download size={18} /> Export JSON backup
        </button>
      </section>

      <div className="grid gap-2">
        {[
          ["/widget", Smartphone, "iPhone Home Screen widget"],
          ["/downloads", Download, "Offline downloads"],
          ["/attribution", Info, "Sources and attribution"],
        ].map(([href, Icon, label]) => {
          const RowIcon = Icon as typeof Info;
          return (
            <Link href={href as string} className="flex min-h-14 items-center gap-3 rounded-2xl px-3 font-bold no-underline" key={href as string}>
              <RowIcon className="text-muted" size={20} />
              <span className="flex-1">{label as string}</span>
              <ChevronRight className="text-muted" size={18} />
            </Link>
          );
        })}
      </div>
      <footer className="mt-8 pb-2 text-center text-xs leading-5 text-muted">
        <p className="font-bold uppercase tracking-[0.12em]">Last updated</p>
        <time dateTime={buildTimestamp}>{formattedBuildTimestamp}</time>
      </footer>
    </main>
  );
}
