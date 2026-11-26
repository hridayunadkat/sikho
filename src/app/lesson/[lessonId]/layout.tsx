import { Suspense, type ReactNode } from "react";

export default function LessonLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="page flex min-h-dvh flex-col gap-6">
          <div className="h-12 animate-pulse rounded-2xl bg-[var(--surface-2)]" />
          <div className="card flex-1 animate-pulse" />
        </main>
      }
    >
      {children}
    </Suspense>
  );
}
