"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { Send } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { createClient } from "@/lib/supabase/client";

const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export function NotificationSettings() {
  const { preferences, updatePreferences } = useApp();
  const [status, setStatus] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const supported =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  const installed =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone));

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const supabase = createClient();
    let active = true;
    void supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const enablePush = async () => {
    setStatus("");
    if (!signedIn) {
      setStatus("Sign in before enabling synced reminders.");
      return;
    }
    if (!supported) {
      setStatus("Push is not supported in this browser.");
      return;
    }
    if (!installed && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
      setStatus("On iPhone, add SIKHO to your Home Screen before enabling push.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus("Notification permission was not granted. You can change it in device settings.");
      return;
    }
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      setStatus("Push delivery is not configured on this deployment.");
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(subscription),
    });
    if (!response.ok) {
      await subscription.unsubscribe();
      setStatus(response.status === 401 ? "Sign in before enabling synced push reminders." : "Could not save this subscription.");
      return;
    }
    await updatePreferences({ pushEnabled: true });
    setStatus("Push reminders are enabled.");
  };

  const disablePush = async () => {
    const registration = await navigator.serviceWorker?.ready;
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      await subscription.unsubscribe();
    }
    await updatePreferences({ pushEnabled: false });
    setStatus("Push reminders are off.");
  };

  const testNotification = async () => {
    const response = await fetch("/api/reminders/test", { method: "POST" });
    const body = await response.json().catch(() => ({}));
    setStatus(
      response.ok
        ? "Test reminder queued."
        : body.error || "Sign in and configure a delivery channel first.",
    );
  };

  return (
    <div className="grid gap-5">
      <div>
        <label className="mb-2 block text-sm font-bold" htmlFor="reminder-time">Reminder time</label>
        <input
          id="reminder-time"
          type="time"
          className="field"
          value={preferences.reminderTime}
          onChange={(event) => void updatePreferences({ reminderTime: event.target.value })}
        />
        <p className="mt-2 text-xs leading-5 text-muted">
          Reminders are checked once daily on the current hosting plan, so this
          time is a preference rather than an exact delivery guarantee.
        </p>
        <label className="mb-2 mt-4 block text-sm font-bold" htmlFor="reminder-timezone">
          Timezone
        </label>
        <select
          id="reminder-timezone"
          className="field"
          value={preferences.timezone}
          onChange={(event) => void updatePreferences({ timezone: event.target.value })}
        >
          {Array.from(
            new Set([
              preferences.timezone,
              "America/New_York",
              "America/Chicago",
              "America/Denver",
              "America/Los_Angeles",
              "Europe/London",
              "Asia/Kolkata",
              "UTC",
            ]),
          ).map((timezone) => (
            <option value={timezone} key={timezone}>{timezone}</option>
          ))}
        </select>
      </div>
      <div>
        <p className="mb-2 text-sm font-bold">Days</p>
        <div className="flex justify-between gap-1">
          {dayLabels.map((label, day) => {
            const active = preferences.reminderDays.includes(day);
            return (
              <button
                key={`${label}-${day}`}
                className="grid size-9 place-items-center rounded-full text-xs font-black"
                style={{
                  background: active ? "var(--teal)" : "var(--surface-2)",
                  color: active ? "white" : "var(--foreground)",
                }}
                aria-label={`${active ? "Disable" : "Enable"} day ${day}`}
                onClick={() =>
                  void updatePreferences({
                    reminderDays: active
                      ? preferences.reminderDays.filter((value) => value !== day)
                      : [...preferences.reminderDays, day].sort(),
                  })
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-2">
        <button
          className="button-secondary w-full justify-between"
          onClick={() => void (preferences.pushEnabled ? disablePush() : enablePush())}
        >
          <span>Phone push</span>
          <span className={preferences.pushEnabled ? "text-teal" : "text-muted"}>
            {preferences.pushEnabled ? "On" : "Enable"}
          </span>
        </button>
        {signedIn ? (
          <button
            className="button-secondary w-full justify-between"
            onClick={() => void updatePreferences({ emailEnabled: !preferences.emailEnabled })}
          >
            <span>Email reminders</span>
            <span className={preferences.emailEnabled ? "text-teal" : "text-muted"}>
              {preferences.emailEnabled ? "On" : "Enable"}
            </span>
          </button>
        ) : (
          <Link href="/auth" className="button-secondary w-full justify-between no-underline">
            <span>Email reminders</span>
            <span className="text-muted">Sign in</span>
          </Link>
        )}
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={preferences.skipReminderWhenComplete}
          onChange={(event) => void updatePreferences({ skipReminderWhenComplete: event.target.checked })}
        />
        Skip reminders after I meet my daily goal
      </label>
      <button className="button-ghost w-full" onClick={() => void testNotification()}>
        <Send size={17} /> Send a test notification
      </button>
      {status && <p role="status" className="rounded-xl bg-[var(--surface-2)] p-3 text-xs leading-5 text-muted">{status}</p>}
    </div>
  );
}
