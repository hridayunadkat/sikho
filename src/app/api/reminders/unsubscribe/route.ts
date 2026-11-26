import { NextResponse, type NextRequest } from "next/server";
import { verifyUnsubscribeToken } from "@/lib/server/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("user");
  const token = request.nextUrl.searchParams.get("token");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  if (!userId || !token || !verifyUnsubscribeToken(userId, token)) {
    return NextResponse.redirect(new URL("/profile?unsubscribe=invalid", appUrl));
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("settings")
    .eq("user_id", userId)
    .single();
  if (!error) {
    await supabase
      .from("user_preferences")
      .update({
        settings: { ...(data.settings ?? {}), emailEnabled: false },
      })
      .eq("user_id", userId);
  }
  return NextResponse.redirect(new URL("/profile?unsubscribe=success", appUrl));
}
