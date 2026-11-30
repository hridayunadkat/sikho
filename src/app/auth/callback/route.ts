import { NextResponse } from "next/server";
import { createClient, SupabaseConfigurationError } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = new URL(
    url.searchParams.get("next") || "/profile",
    url.origin,
  );
  const next =
    requestedNext.origin === url.origin
      ? requestedNext
      : new URL("/profile", url.origin);

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(next);
    } catch (error) {
      if (!(error instanceof SupabaseConfigurationError)) throw error;
    }
  }

  return NextResponse.redirect(new URL("/auth?error=callback", url.origin));
}
