import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="page flex min-h-dvh flex-col items-center justify-center text-center">
      <span className="mb-6 grid size-24 place-items-center rounded-[2rem] bg-[var(--surface-2)]">
        <WifiOff size={42} />
      </span>
      <h1 className="text-3xl font-black">You’re offline</h1>
      <p className="mt-3 max-w-sm leading-7 text-muted">
        Download lessons before going offline. Saved vocabulary and downloaded
        practice remain available on this device.
      </p>
      <Link href="/today" className="button-primary mt-8 no-underline">Try again</Link>
      <Link href="/vocabulary" className="button-ghost mt-2 no-underline">Open saved vocabulary</Link>
    </main>
  );
}
