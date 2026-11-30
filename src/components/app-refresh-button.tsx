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

const waitForWaitingWorker = (registration: ServiceWorkerRegistration) =>
  new Promise<ServiceWorker | null>((resolve) => {
    if (registration.waiting) {
      resolve(registration.waiting);
      return;
    }
    const installing = registration.installing;
    if (!installing) {
      resolve(null);
      return;
    }
    const timeout = window.setTimeout(() => resolve(registration.waiting), 4_000);
    installing.addEventListener("statechange", () => {
      if (installing.state === "installed" || installing.state === "redundant") {
        window.clearTimeout(timeout);
        resolve(registration.waiting);
      }
    });
  });

export async function requestAppUpdate() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;
  await registration.update();
  const waiting = await waitForWaitingWorker(registration);
  if (waiting) {
    const controllerChange = waitForControllerChange();
    waiting.postMessage({ type: "SKIP_WAITING" });
    await controllerChange;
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
