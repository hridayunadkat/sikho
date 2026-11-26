"use client";

import { useEffect } from "react";
import { useApp } from "@/components/app-provider";
import { localDateKey } from "@/lib/progress/date";

type BadgeNavigator = Navigator & {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export function BadgeManager() {
  const { ready, preferences, completions } = useApp();

  useEffect(() => {
    if (!ready) return;
    const badge = navigator as BadgeNavigator;
    if (!badge.setAppBadge || !badge.clearAppBadge) return;
    if (!preferences.appBadgeEnabled) {
      void badge.clearAppBadge();
      return;
    }
    const today = localDateKey(new Date(), preferences.timezone);
    const xp = completions
      .filter((item) => item.localDate === today)
      .reduce((sum, item) => sum + item.xp, 0);
    if (xp >= preferences.dailyMinutes * 2) void badge.clearAppBadge();
    else void badge.setAppBadge(1);
  }, [completions, preferences, ready]);

  return null;
}
