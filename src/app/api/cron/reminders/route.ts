import { NextResponse, type NextRequest } from "next/server";
import { processDueReminders } from "@/lib/server/reminders";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    return NextResponse.json(await processDueReminders());
  } catch (error) {
    console.error("Reminder cron failed", error);
    return NextResponse.json({ error: "Reminder processing failed." }, { status: 500 });
  }
}
