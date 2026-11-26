"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Cloud, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setLoading(true);
    setStatus("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setStatus("Check your email for a secure sign-in link.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not start sign-in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page flex min-h-dvh flex-col">
      <Link href="/profile" className="mb-8 grid size-11 place-items-center rounded-full">
        <ArrowLeft />
      </Link>
      <div className="my-auto">
        <span className="mx-auto mb-6 grid size-20 place-items-center rounded-[1.7rem] bg-[color-mix(in_srgb,var(--teal)_14%,var(--surface))] text-teal">
          <Cloud size={36} />
        </span>
        <div className="text-center">
          <p className="eyebrow mb-2">Optional account</p>
          <h1 className="text-3xl font-black">Back up your learning</h1>
          <p className="mt-3 leading-7 text-muted">
            Sign in by email to sync progress and enable reliable reminders.
            Your guest progress stays on this device until sync succeeds.
          </p>
        </div>
        <label className="mb-2 mt-8 block text-sm font-bold" htmlFor="email">Email address</label>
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
        <button className="button-primary mt-4 w-full" disabled={!email || loading} onClick={() => void signIn()}>
          {loading ? "Sending link…" : "Email me a sign-in link"}
        </button>
        {status && <p role="status" className="mt-4 rounded-xl bg-[var(--surface-2)] p-3 text-sm leading-6 text-muted">{status}</p>}
      </div>
      <p className="mt-8 text-center text-xs leading-5 text-muted">
        You can keep learning as a guest. Email reminders require a verified address
        and include an unsubscribe link.
      </p>
    </main>
  );
}
