import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, SupabaseConfigurationError } from "@/lib/supabase/server";

const subscriptionSchema = z.object({
  endpoint: z.url().max(4096),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512),
  }),
});

async function authenticatedClient(request: NextRequest) {
  const supabase = await createClient(request.headers.get("authorization"));
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function POST(request: NextRequest) {
  try {
    const parsed = subscriptionSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
    const { user } = await authenticatedClient(request);
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const admin = createAdminClient();
    const { data: existing, error: lookupError } = await admin
      .from("push_subscriptions")
      .select("user_id,p256dh,auth")
      .eq("endpoint", parsed.data.endpoint)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (
      existing &&
      existing.user_id !== user.id &&
      (existing.p256dh !== parsed.data.keys.p256dh ||
        existing.auth !== parsed.data.keys.auth)
    ) {
      return NextResponse.json(
        { error: "This push endpoint could not be verified." },
        { status: 409 },
      );
    }
    const { error } = await admin.from("push_subscriptions").upsert(
      {
        user_id: user.id,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
        user_agent: request.headers.get("user-agent"),
        expires_at: parsed.data.expirationTime
          ? new Date(parsed.data.expirationTime).toISOString()
          : null,
      },
      { onConflict: "endpoint" },
    );
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    const status = error instanceof SupabaseConfigurationError ? 503 : 500;
    return NextResponse.json(
      { error: status === 503 ? "Push storage is not configured." : "Could not save push subscription." },
      { status },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const endpoint = z.object({ endpoint: z.url() }).safeParse(await request.json());
    if (!endpoint.success) return NextResponse.json({ error: "Invalid endpoint." }, { status: 400 });
    const { supabase, user } = await authenticatedClient(request);
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("user_id", user.id)
      .eq("endpoint", endpoint.data.endpoint);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    const status = error instanceof SupabaseConfigurationError ? 503 : 500;
    return NextResponse.json({ error: "Could not remove push subscription." }, { status });
  }
}
