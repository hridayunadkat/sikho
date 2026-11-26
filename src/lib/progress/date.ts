export function localDateKey(date = new Date(), timezone?: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function uniqueActiveDays(localDates: string[]) {
  return [...new Set(localDates)].sort();
}

export function calculateStreak(localDates: string[], todayKey: string) {
  const completed = new Set(localDates);
  const cursor = new Date(`${todayKey}T12:00:00Z`);
  let streak = 0;

  if (!completed.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
