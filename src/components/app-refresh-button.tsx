"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";

const waitForControllerChange = () =>
  new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, 4_000);
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.clearTimeout(timeout);
        resolve();
      },
      { once: true },
    );
  });

export async function requestAppUpdate() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;
  await registration.update();
  if (registration.installing || registration.waiting) {
    await waitForControllerChange();
  }
}

export function AppRefreshButton() {
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await requestAppUpdate();
    } finally {
      window.location.reload();
    }
  };

  return (
    <button
      type="button"
      className="grid size-10 place-items-center rounded-full bg-[var(--surface-2)] text-foreground"
      aria-label="Refresh app and check for updates"
      title="Refresh app"
      disabled={refreshing}
      onClick={() => void refresh()}
    >
      <RefreshCw
        size={18}
        className={refreshing ? "animate-spin" : undefined}
      />
    </button>
  );
}
