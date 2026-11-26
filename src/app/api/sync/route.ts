import { NextResponse, type NextRequest } from "next/server";

import { syncRequestSchema, type SyncRequest } from "@/lib/server/sync-schema";
import {
  createClient,
  SupabaseConfigurationError,
} from "@/lib/supabase/server";

const MAX_BODY_BYTES = 1_000_000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

async function authenticate(request: NextRequest) {
  const supabase = await createClient(request.headers.get("authorization"));
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null };
  }

  return { supabase, user };
}

async function readServerState(supabase: SupabaseClient) {
  const [
    profile,
    preferences,
    vocabulary,
    progressEvents,
    lessonCompletions,
    pushSubscriptions,
    reminderDeliveries,
  ] = await Promise.all([
    supabase.from("profiles").select("*").maybeSingle(),
    supabase.from("user_preferences").select("*").maybeSingle(),
    supabase
      .from("user_vocabulary")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("progress_events")
      .select("*")
      .order("occurred_at", { ascending: true }),
    supabase
      .from("lesson_completions")
      .select("*")
      .order("completed_at", { ascending: true }),
    supabase
      .from("push_subscriptions")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("reminder_deliveries")
      .select("*")
      .order("local_date", { ascending: true }),
  ]);

  const results = [
    profile,
    preferences,
    vocabulary,
    progressEvents,
    lessonCompletions,
    pushSubscriptions,
    reminderDeliveries,
  ];
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw failed.error;
  }

  return {
    profile: profile.data,
    preferences: preferences.data,
    vocabulary: vocabulary.data ?? [],
    progressEvents: progressEvents.data ?? [],
    lessonCompletions: lessonCompletions.data ?? [],
    pushSubscriptions: pushSubscriptions.data ?? [],
    reminderDeliveries: reminderDeliveries.data ?? [],
  };
}

async function upsertBatch(
  supabase: SupabaseClient,
  userId: string,
  input: SyncRequest,
) {
  const operations = [];

  if (input.profile) {
    operations.push(
      supabase.from("profiles").upsert(
        {
          id: userId,
          display_name: input.profile.displayName,
          avatar_url: input.profile.avatarUrl,
        },
        { onConflict: "id" },
      ),
    );
  }

  if (input.preferences) {
    operations.push(
      supabase.from("user_preferences").upsert(
        {
          user_id: userId,
          locale: input.preferences.locale,
          timezone: input.preferences.timezone,
          reminders_enabled: input.preferences.remindersEnabled,
          reminder_time: input.preferences.reminderTime,
          settings: input.preferences.settings,
        },
        { onConflict: "user_id" },
      ),
    );
  }

  if (input.vocabulary.length > 0) {
    operations.push(
      supabase.from("user_vocabulary").upsert(
        input.vocabulary.map((item) => ({
          user_id: userId,
          term_key: item.termKey,
          gujarati: item.gujarati,
          transliteration: item.transliteration ?? null,
          translation: item.translation,
          status: item.status,
          learned_at: item.learnedAt ?? null,
          last_reviewed_at: item.lastReviewedAt ?? null,
          review_count: item.reviewCount,
          correct_count: item.correctCount,
          mistake_count: item.mistakeCount,
          favorite: item.favorite,
          schedule: item.schedule,
        })),
        { onConflict: "user_id,term_key" },
      ),
    );
  }

  if (input.progressEvents.length > 0) {
    operations.push(
      supabase.from("progress_events").upsert(
        input.progressEvents.map((event) => ({
          user_id: userId,
          event_id: event.eventId,
          event_type: event.eventType,
          lesson_id: event.lessonId ?? null,
          occurred_at: event.occurredAt,
          payload: event.payload,
        })),
        {
          onConflict: "user_id,event_id",
          ignoreDuplicates: true,
        },
      ),
    );
  }

  if (input.lessonCompletions.length > 0) {
    operations.push(
      supabase.from("lesson_completions").upsert(
        input.lessonCompletions.map((completion) => ({
          user_id: userId,
          completion_id: completion.completionId,
          lesson_id: completion.lessonId,
          completed_at: completion.completedAt,
          score: completion.score ?? null,
          metadata: completion.metadata,
        })),
        { onConflict: "user_id,completion_id" },
      ),
    );
  }

  if (input.pushSubscriptions.length > 0) {
    operations.push(
      supabase.from("push_subscriptions").upsert(
        input.pushSubscriptions.map((subscription) => ({
          user_id: userId,
          endpoint: subscription.endpoint,
          p256dh: subscription.p256dh,
          auth: subscription.auth,
          user_agent: subscription.userAgent ?? null,
          expires_at: subscription.expiresAt ?? null,
        })),
        { onConflict: "user_id,endpoint" },
      ),
    );
  }

  if (input.reminderDeliveries.length > 0) {
    operations.push(
      supabase.from("reminder_deliveries").upsert(
        input.reminderDeliveries.map((delivery) => ({
          user_id: userId,
          channel: delivery.channel,
          local_date: delivery.localDate,
          status: delivery.status,
          provider_message_id: delivery.providerMessageId ?? null,
          attempted_at: delivery.attemptedAt ?? null,
          delivered_at: delivery.deliveredAt ?? null,
          error: delivery.error ?? null,
        })),
        { onConflict: "user_id,channel,local_date" },
      ),
    );
  }

  const results = await Promise.all(operations);
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw failed.error;
  }
}

function handleServerError(error: unknown) {
  if (error instanceof SupabaseConfigurationError) {
    return json({ error: "Supabase is not configured on this server." }, 503);
  }

  console.error("Supabase sync failed", error);
  return json({ error: "Unable to synchronize data." }, 500);
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await authenticate(request);
    if (!user) {
      return json({ error: "Authentication required." }, 401);
    }

    const state = await readServerState(supabase);
    return json({
      syncedAt: new Date().toISOString(),
      state,
    });
  } catch (error) {
    return handleServerError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return json({ error: "Request body is too large." }, 413);
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ error: "Request body is too large." }, 413);
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "Request body must be valid JSON." }, 400);
    }

    const parsed = syncRequestSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        {
          error: "Invalid sync payload.",
          issues: parsed.error.issues.map(({ path, message }) => ({
            path,
            message,
          })),
        },
        400,
      );
    }

    const { supabase, user } = await authenticate(request);
    if (!user) {
      return json({ error: "Authentication required." }, 401);
    }

    await upsertBatch(supabase, user.id, parsed.data);
    const state = await readServerState(supabase);

    return json({
      syncedAt: new Date().toISOString(),
      state,
    });
  } catch (error) {
    return handleServerError(error);
  }
}
