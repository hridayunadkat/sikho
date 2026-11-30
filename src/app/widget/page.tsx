import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Smartphone } from "lucide-react";

export const metadata = {
  title: "iPhone Widget",
};

export default function WidgetPage() {
  return (
    <main className="page">
      <header className="mb-7 flex items-center gap-3">
        <Link
          href="/profile"
          className="grid size-11 place-items-center rounded-full"
          aria-label="Back to profile"
        >
          <ArrowLeft />
        </Link>
        <div>
          <p className="eyebrow">Scriptable</p>
          <h1 className="text-3xl font-black">iPhone widget</h1>
        </div>
      </header>

      <section className="card p-5">
        <span className="grid size-14 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--teal)_14%,var(--surface))] text-teal">
          <Smartphone size={26} />
        </span>
        <h2 className="mt-4 text-xl font-black">See your learning at a glance</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          The widget shows today’s XP, your streak, reviews due, completed
          lessons, and the next lesson to start.
        </p>
        <a
          href="/SikhoWidget.js"
          download
          className="button-primary mt-5 w-full no-underline"
        >
          <Download size={18} /> Download SIKHO widget
        </a>
      </section>

      <section className="card mt-4 p-5">
        <p className="eyebrow mb-4">Set up</p>
        <ol className="grid list-decimal gap-4 pl-5 text-sm leading-6">
          <li>
            Install the free{" "}
            <a
              href="https://apps.apple.com/app/scriptable/id1405459188"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-teal"
            >
              Scriptable app <ExternalLink className="inline" size={13} />
            </a>
            .
          </li>
          <li>
            Open the downloaded file, copy its contents into a new Scriptable
            script, and name it <strong>SIKHO</strong>.
          </li>
          <li>
            Run the script once and sign in with the same SIKHO account used in
            this app. The password is sent directly to Supabase and is not saved.
          </li>
          <li>
            Long-press the iPhone Home Screen, tap <strong>+</strong>, choose
            Scriptable, then select the SIKHO script in the widget settings.
          </li>
        </ol>
      </section>

      <p className="mt-5 text-xs leading-5 text-muted">
        Your refresh token is stored in the iPhone Keychain by Scriptable. The
        widget can only read progress belonging to your signed-in account.
      </p>
    </main>
  );
}
