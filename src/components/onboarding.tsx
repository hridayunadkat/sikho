"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MessageCircleMore } from "lucide-react";
import { useApp } from "@/components/app-provider";
import type { UserPreferences } from "@/lib/types";

export function Onboarding() {
  const router = useRouter();
  const { ready, preferences, updatePreferences } = useApp();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(preferences);

  useEffect(() => {
    const timer = window.setTimeout(() => setForm(preferences), 0);
    return () => window.clearTimeout(timer);
  }, [preferences]);
  useEffect(() => {
    if (ready && preferences.onboarded) router.replace("/today");
  }, [ready, preferences.onboarded, router]);

  const patch = (value: Partial<UserPreferences>) =>
    setForm((current) => ({ ...current, ...value }));

  const finish = async () => {
    await updatePreferences({ ...form, onboarded: true });
    router.push("/today");
  };

  return (
    <main className="page flex min-h-dvh flex-col">
      <div className="mb-7 flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand text-white">
          <MessageCircleMore aria-hidden size={25} />
        </span>
        <div>
          <p className="text-xl font-black">SIKHO</p>
          <p className="text-xs font-semibold text-muted">Gujarati, one chat at a time</p>
        </div>
      </div>
      <div className="mb-9 flex gap-2" aria-label={`Step ${step + 1} of 4`}>
        {[0, 1, 2, 3].map((item) => (
          <span
            key={item}
            className="h-2 flex-1 rounded-full"
            style={{ background: item <= step ? "var(--brand)" : "var(--border)" }}
          />
        ))}
      </div>

      <section className="flex flex-1 flex-col">
        {step === 0 && (
          <div className="my-auto text-center">
            <div className="gujarati mx-auto mb-7 grid size-28 place-items-center rounded-[2rem] bg-[color-mix(in_srgb,var(--yellow)_28%,var(--surface))] text-6xl font-black text-teal">
              કેમ
            </div>
            <p className="eyebrow mb-3">Practical Gujarati</p>
            <h1 className="text-4xl font-black leading-tight tracking-[-0.04em]">
              Speak more with the people you love.
            </h1>
            <p className="mt-4 leading-7 text-muted">
              Short lessons for real conversations. Add Gujarati script at your pace.
            </p>
          </div>
        )}

        {step === 1 && (
          <div>
            <p className="eyebrow mb-2">About you</p>
            <h1 className="mb-7 text-3xl font-black">Personalize your path.</h1>
            <label className="mb-2 block text-sm font-bold" htmlFor="name">
              What should we call you?
            </label>
            <input
              id="name"
              className="field mb-6"
              value={form.name}
              placeholder="Your name"
              onChange={(event) => patch({ name: event.target.value })}
            />
            <div className="grid gap-3">
              {[
                ["beginner", "Complete beginner", "Start with sounds and useful phrases"],
                ["some-gujarati", "I know some Gujarati", "Move a little faster"],
              ].map(([value, title, note]) => (
                <button
                  key={value}
                  className={`choice ${form.level === value ? "choice-selected" : ""}`}
                  aria-pressed={form.level === value}
                  onClick={() => patch({ level: value as UserPreferences["level"] })}
                >
                  {title}
                  <span className="mt-1 block text-xs font-medium text-muted">{note}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="eyebrow mb-2">Your goal</p>
            <h1 className="mb-7 text-3xl font-black">What brings you here?</h1>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["family", "Talk with family"],
                ["speaking", "Everyday speaking"],
                ["travel", "Travel"],
                ["reading", "Reading"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={`choice min-h-24 text-center ${form.goal === value ? "choice-selected" : ""}`}
                  aria-pressed={form.goal === value}
                  onClick={() => patch({ goal: value as UserPreferences["goal"] })}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mb-3 mt-7 text-sm font-bold">Daily practice</p>
            <div className="grid grid-cols-3 gap-3">
              {[5, 10, 15].map((minutes) => (
                <button
                  key={minutes}
                  className={`choice text-center ${form.dailyMinutes === minutes ? "choice-selected" : ""}`}
                  aria-pressed={form.dailyMinutes === minutes}
                  onClick={() => patch({ dailyMinutes: minutes as 5 | 10 | 15 })}
                >
                  {minutes} min
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="eyebrow mb-2">Word display</p>
            <h1 className="mb-7 text-3xl font-black">Choose your starting view.</h1>
            <div className="grid gap-3">
              {[
                ["gujarati-and-phonetic", "પાણી · pāṇī", "Gujarati + phonetic"],
                ["phonetic-first", "pāṇī · પાણી", "Phonetic first"],
                ["gujarati-only", "પાણી", "Gujarati only"],
              ].map(([value, sample, label]) => (
                <button
                  key={value}
                  className={`choice ${form.displayPreference === value ? "choice-selected" : ""}`}
                  aria-pressed={form.displayPreference === value}
                  onClick={() =>
                    patch({
                      displayPreference: value as UserPreferences["displayPreference"],
                      showTransliteration: value !== "gujarati-only",
                    })
                  }
                >
                  <span className="gujarati block text-xl">{sample}</span>
                  <span className="mt-1 block text-xs font-medium text-muted">{label}</span>
                </button>
              ))}
            </div>
            <p className="mt-5 rounded-2xl bg-[var(--surface-2)] p-4 text-sm leading-6 text-muted">
              English pronunciation guides are approximations. You can toggle each
              display layer independently later.
            </p>
            <label className="mb-2 mt-5 block text-sm font-bold" htmlFor="onboarding-reminder">
              Preferred reminder time
            </label>
            <input
              id="onboarding-reminder"
              className="field"
              type="time"
              value={form.reminderTime}
              onChange={(event) => patch({ reminderTime: event.target.value })}
            />
            <p className="mt-2 text-xs text-muted">
              {form.timezone}. Delivery is checked once daily on the current
              hosting plan. Push and email remain off until you enable them.
            </p>
          </div>
        )}
      </section>

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button className="button-secondary flex-1" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        <button
          className="button-primary flex-[2] disabled:opacity-50"
          disabled={step === 1 && !form.name.trim()}
          onClick={() => (step === 3 ? void finish() : setStep(step + 1))}
        >
          {step === 3 ? "Start learning" : "Continue"}
          <ArrowRight aria-hidden size={20} />
        </button>
      </div>
    </main>
  );
}
