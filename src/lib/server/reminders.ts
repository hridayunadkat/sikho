import "server-only";

import crypto from "node:crypto";
import * as webpush from "web-push";
import { Resend } from "resend";
import { z } from "zod";
import {
  isWithinReminderWindow,
  localReminderParts,
} from "@/lib/reminders/time";
import { createAdminClient } from "@/lib/supabase/admin";

type ReminderSettings = {
  pushEnabled?: boolean;
  emailEnabled?: boolean;
  reminderDays?: number[];
  skipReminderWhenComplete?: boolean;
  dailyMinutes?: number;
};

const reminderSettingsSchema = z
  .object({
    pushEnabled: z.boolean().optional(),
    emailEnabled: z.boolean().optional(),
    reminderDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    skipReminderWhenComplete: z.boolean().optional(),
    dailyMinutes: z.number().int().min(1).max(180).optional(),
  })
  .passthrough();

function unsubscribeToken(userId: string) {
  const secret = process.env.REMINDER_TOKEN_SECRET;
  if (!secret) throw new Error("REMINDER_TOKEN_SECRET is not configured.");
  return crypto.createHmac("sha256", secret).update(userId).digest("hex");
}

export function verifyUnsubscribeToken(userId: string, token: string) {
  const expected = unsubscribeToken(userId);
  return (
    expected.length === token.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token))
  );
}

async function claimDelivery(
  userId: string,
  channel: "push" | "email",
  localDate: string,
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("reminder_deliveries")
    .insert({ user_id: userId, channel, local_date: localDate, status: "pending" })
    .select("id")
    .single();
  if (error?.code === "23505") return null;
  if (error) throw error;
  return data.id as string;
}

async function updateDelivery(
  id: string,
  status: "sent" | "failed" | "skipped",
  extra: Record<string, unknown> = {},
) {
  const { error } = await createAdminClient()
    .from("reminder_deliveries")
    .update({
      status,
      attempted_at: new Date().toISOString(),
      ...(status === "sent" ? { delivered_at: new Date().toISOString() } : {}),
      ...extra,
    })
    .eq("id", id);
  if (error) throw error;
}

async function sendPush(userId: string, deliveryId: string | null, appUrl: string) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) throw new Error("VAPID is not configured.");
  webpush.setVapidDetails(subject, publicKey, privateKey);
  const supabase = createAdminClient();
  const { data: subscriptions, error } = await supabase
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth")
    .eq("user_id", userId);
  if (error) throw error;
  if (!subscriptions?.length) {
    if (deliveryId) {
      await updateDelivery(deliveryId, "skipped", { error: "No active push subscription." });
      return false;
    }
    throw new Error("No active push subscription.");
  }
  let sent = 0;
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify({
          title: "Ready for 5 minutes of Gujarati?",
          body: "Your next lesson is waiting.",
          url: `${appUrl}/today`,
          tag: "daily-reminder",
        }),
      );
      sent += 1;
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
      }
    }
  }
  if (deliveryId) {
    await updateDelivery(
      deliveryId,
      sent ? "sent" : "failed",
      sent ? {} : { error: "No push endpoint accepted the reminder." },
    );
  }
  if (!sent) throw new Error("No push endpoint accepted the reminder.");
  return true;
}

async function sendEmail(userId: string, deliveryId: string | null, appUrl: string) {
  if (!process.env.RESEND_API_KEY || !process.env.REMINDER_FROM_EMAIL) {
    throw new Error("Email delivery is not configured.");
  }
  const supabase = createAdminClient();
  const { data } = await supabase.auth.admin.getUserById(userId);
  const email = data.user?.email;
  if (!email || !data.user?.email_confirmed_at) {
    if (deliveryId) {
      await updateDelivery(deliveryId, "skipped", { error: "Verified email is required." });
      return false;
    }
    throw new Error("Verified email is required.");
  }
  const unsubscribe = `${appUrl}/api/reminders/unsubscribe?user=${encodeURIComponent(userId)}&token=${unsubscribeToken(userId)}`;
  const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.REMINDER_FROM_EMAIL,
    to: email,
    subject: "Your Gujarati lesson is waiting",
    html: `<div style="font-family:system-ui;max-width:520px;margin:auto;padding:32px"><h1>Ready for 5 minutes of Gujarati?</h1><p>Your next lesson is waiting.</p><p><a href="${appUrl}/today" style="display:inline-block;background:#ff6b4a;color:white;padding:14px 20px;border-radius:12px;text-decoration:none;font-weight:700">Start today’s lesson</a></p><p style="margin-top:36px;font-size:12px;color:#667"><a href="${unsubscribe}">Unsubscribe from email reminders</a></p></div>`,
    headers: { "List-Unsubscribe": `<${unsubscribe}>` },
  });
  if (result.error) throw new Error(result.error.message);
  if (deliveryId) {
    await updateDelivery(deliveryId, "sent", { provider_message_id: result.data?.id });
  }
  return true;
}

export async function processDueReminders(now = new Date()) {
  const supabase = createAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { data: preferences, error } = await supabase
    .from("user_preferences")
    .select("user_id,timezone,reminder_time,settings")
    .eq("reminders_enabled", true);
  if (error) throw error;
  let sent = 0;

  for (const preference of preferences ?? []) {
    try {
      if (!preference.reminder_time) continue;
      const parsedSettings = reminderSettingsSchema.safeParse(
        preference.settings ?? {},
      );
      if (!parsedSettings.success) continue;
      const settings: ReminderSettings = parsedSettings.data;
      const local = localReminderParts(preference.timezone, now);
      if (
        !(settings.reminderDays ?? [0, 1, 2, 3, 4, 5, 6]).includes(local.day) ||
        !isWithinReminderWindow(local.time, preference.reminder_time)
      ) {
        continue;
      }
      if (settings.skipReminderWhenComplete) {
        const { data: completed } = await supabase
          .from("lesson_completions")
          .select("metadata")
          .eq("user_id", preference.user_id)
          .contains("metadata", { localDate: local.date });
        const earnedXp = (completed ?? []).reduce(
          (sum, row) =>
            sum + Number((row.metadata as { xp?: number } | null)?.xp ?? 0),
          0,
        );
        if (earnedXp >= (settings.dailyMinutes ?? 5) * 2) continue;
      }
      for (const channel of ["push", "email"] as const) {
        if (channel === "push" && !settings.pushEnabled) continue;
        if (channel === "email" && !settings.emailEnabled) continue;
        const deliveryId = await claimDelivery(preference.user_id, channel, local.date);
        if (!deliveryId) continue;
        try {
          const delivered =
            channel === "push"
              ? await sendPush(preference.user_id, deliveryId, appUrl)
              : await sendEmail(preference.user_id, deliveryId, appUrl);
          if (delivered) sent += 1;
        } catch (deliveryError) {
          await updateDelivery(deliveryId, "failed", {
            error: deliveryError instanceof Error ? deliveryError.message.slice(0, 5000) : "Delivery failed.",
          });
        }
      }
    } catch (preferenceError) {
      console.error("Skipping invalid reminder preference", preference.user_id, preferenceError);
    }
  }
  return { checked: preferences?.length ?? 0, sent };
}

export async function sendTestReminder(userId: string) {
  const supabase = createAdminClient();
  const { data: preferences } = await supabase
    .from("user_preferences")
    .select("settings,timezone")
    .eq("user_id", userId)
    .single();
  const settings = (preferences?.settings ?? {}) as ReminderSettings;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const channel = settings.pushEnabled ? "push" : settings.emailEnabled ? "email" : null;
  if (!channel) throw new Error("No reminder channel is enabled.");
  if (channel === "push") await sendPush(userId, null, appUrl);
  else await sendEmail(userId, null, appUrl);
}
