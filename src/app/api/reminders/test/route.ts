import { NextResponse, type NextRequest } from "next/server";
import { sendTestReminder } from "@/lib/server/reminders";
import { createClient, SupabaseConfigurationError } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient(request.headers.get("authorization"));
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in before testing reminders." }, { status: 401 });
    await sendTestReminder(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof SupabaseConfigurationError
        ? "Reminder services are not configured."
        : error instanceof Error
          ? error.message
          : "Could not send a test reminder.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
