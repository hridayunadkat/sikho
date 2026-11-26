# Vaato — Gujarati Learning PWA

Vaato is a mobile-first Gujarati learning app for English-speaking beginners. It
ships with 20 short lessons, 100+ practical words and phrases, offline progress,
SM-2 reviews, vocabulary export, and optional production integrations for sync,
Web Push, email reminders, and Gujarati text-to-speech.

## Run and verify

Use Node.js 22+:

```bash
npm install
cp .env.example .env.local
npm run dev
```

The guest learning loop works without credentials. Before deployment run:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install webkit
npm run test:e2e
```

## Production setup

1. Create a Supabase project and apply
   `supabase/migrations/20261126173100_create_sync_schema.sql`.
2. Add the Supabase URL, publishable key, and server-only service role key from
   `.env.example`. Add `https://YOUR_DOMAIN/auth/callback` as an Auth redirect.
3. Generate VAPID keys with `npx web-push generate-vapid-keys`.
4. Verify a Resend sender domain and configure the Resend and unsubscribe
   secrets.
5. Enable Google Cloud Text-to-Speech and set the server-only API key if
   synthetic Gujarati audio is desired.
6. Deploy over HTTPS. `vercel.json` runs reminders every five minutes; frequent
   cron schedules may require a paid Vercel plan.

The database migration creates `profiles`, `user_preferences`,
`user_vocabulary`, `progress_events`, `lesson_completions`,
`push_subscriptions`, and `reminder_deliveries`, all protected by per-user RLS.
Never expose the service role, VAPID private key, Resend key, or speech key.

## iPhone behavior

Open the HTTPS deployment in Safari, tap Share, then **Add to Home Screen**.
Push on iPhone requires iOS/iPadOS 16.4+, Home Screen installation, and an
explicit tap on the enable button. The app includes a manifest, Apple touch
icon, standalone display, service worker, safe-area spacing, offline shell, and
lesson downloads.

A PWA cannot provide a native WidgetKit Home Screen widget. Vaato uses an
in-app Word of the Day instead. Pronunciation assessment is not implemented or
claimed.

## Audio, content, and offline data

Natural-sounding neural Gujarati audio is bundled for every curriculum word and
example sentence and is visibly labeled synthetic. It uses the female voice
from the CC BY 4.0 Indic Tiny TTS Gujarati model. A configured Google `gu-IN`
voice or a detected `gu-*` device voice remains available as a fallback;
Gujarati is never sent to an English voice.

To regenerate the bundled files, use Python 3.10–3.13, `ffmpeg`, and:

```sh
python -m pip install -r scripts/content/requirements-audio.txt
PYTHON=python npm run audio:generate
```

The initial project-authored curriculum is CC0 and every item is marked
`needs_native_review`; no native review is claimed. The attribution page lists
evaluated datasets and licenses. Gated IndicVoices data and share-alike
dictionary/speech dumps are not bundled.

IndexedDB stores guest preferences, vocabulary, SM-2 schedules, immutable
events, lesson completions, and download records. Signed-in retries use stable
event IDs and database uniqueness constraints to avoid duplicate progress.

---

This project was bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).
