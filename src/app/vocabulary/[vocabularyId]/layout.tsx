import { Suspense, type ReactNode } from "react";

export default function VocabularyDetailLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <div className="card h-80 animate-pulse" />
        </main>
      }
    >
      {children}
    </Suspense>
  );
}
