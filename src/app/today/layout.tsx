import { Suspense, type ReactNode } from "react";

export default function TodayLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="page grid gap-5">
          <div className="h-16 animate-pulse rounded-2xl bg-[var(--surface-2)]" />
          <div className="card h-72 animate-pulse" />
        </main>
      }
    >
      {children}
    </Suspense>
  );
}
