"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Cloud, LockKeyhole, Mail, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signup" | "login";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setStatus("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { display_name: name.trim() || null },
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/profile");
          return;
        }
        setStatus("Account created. Check your email to verify it, then log in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.replace("/profile");
      }
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : mode === "signup"
            ? "Could not create your account."
            : "Could not log in.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page flex min-h-dvh flex-col">
      <Link
        href="/profile"
        className="mb-8 grid size-11 place-items-center rounded-full"
        aria-label="Back to profile"
      >
        <ArrowLeft />
      </Link>
      <form
        className="my-auto"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <span className="mx-auto mb-6 grid size-20 place-items-center rounded-[1.7rem] bg-[color-mix(in_srgb,var(--teal)_14%,var(--surface))] text-teal">
          <Cloud size={36} />
        </span>
        <div className="text-center">
          <p className="eyebrow mb-2">Optional account</p>
          <h1 className="text-3xl font-black">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-3 leading-7 text-muted">
            {mode === "signup"
              ? "Save your current progress and continue learning on any device."
              : "Log in to restore your saved Gujarati progress."}
          </p>
        </div>
        <div className="mt-8 grid grid-cols-2 rounded-2xl bg-[var(--surface-2)] p-1">
          {(["signup", "login"] as const).map((option) => (
            <button
              key={option}
              type="button"
              className="rounded-xl px-3 py-3 text-sm font-black"
              style={{
                background: mode === option ? "var(--surface)" : "transparent",
                color: mode === option ? "var(--foreground)" : "var(--muted)",
                boxShadow: mode === option ? "var(--shadow)" : "none",
              }}
              onClick={() => {
                setMode(option);
                setStatus("");
              }}
            >
              {option === "signup" ? "Create account" : "Log in"}
            </button>
          ))}
        </div>
        {mode === "signup" && (
          <>
            <label className="mb-2 mt-6 block text-sm font-bold" htmlFor="name">
              Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3.5 text-muted" size={19} />
              <input
                id="name"
                type="text"
                className="field pl-11"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
              />
            </div>
          </>
        )}
        <label
          className={`mb-2 block text-sm font-bold ${mode === "signup" ? "mt-4" : "mt-6"}`}
          htmlFor="email"
        >
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-3.5 text-muted" size={19} />
          <input
            id="email"
            type="email"
            className="field pl-11"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
        <label className="mb-2 mt-4 block text-sm font-bold" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <LockKeyhole className="absolute left-3 top-3.5 text-muted" size={19} />
          <input
            id="password"
            type="password"
            className="field pl-11"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={8}
          />
        </div>
        <button
          type="submit"
          className="button-primary mt-5 w-full"
          disabled={!email || password.length < 8 || loading}
        >
          {loading
            ? mode === "signup"
              ? "Creating account…"
              : "Logging in…"
            : mode === "signup"
              ? "Create account"
              : "Log in"}
        </button>
        {status && <p role="status" className="mt-4 rounded-xl bg-[var(--surface-2)] p-3 text-sm leading-6 text-muted">{status}</p>}
      </form>
      <p className="mt-8 text-center text-xs leading-5 text-muted">
        Your existing guest progress stays on this device until your first successful
        account sync.
      </p>
    </main>
  );
}
