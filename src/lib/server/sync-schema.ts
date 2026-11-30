import "server-only";

import { z } from "zod";

const jsonValueSchema: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

const jsonObjectSchema = z
  .record(z.string(), jsonValueSchema)
  .default({});
const timestampSchema = z.string().datetime({ offset: true });
const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value);
  }, "Must be a valid calendar date");
const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  }, "Must be a valid IANA timezone");
const batch = <T extends z.ZodTypeAny>(item: T) => z.array(item).max(1000);

export const syncRequestSchema = z
  .object({
    profile: z
      .object({
        displayName: z.string().trim().min(1).max(100).nullable(),
        avatarUrl: z.string().url().max(2048).nullable(),
      })
      .strict()
      .optional(),
    preferences: z
      .object({
        locale: z.string().trim().min(2).max(35),
        timezone: timezoneSchema,
        remindersEnabled: z.boolean(),
        reminderTime: z
          .string()
          .regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/)
          .nullable(),
        settings: jsonObjectSchema,
      })
      .strict()
      .optional(),
    vocabulary: batch(
      z
        .object({
          termKey: z.string().trim().min(1).max(200),
          gujarati: z.string().trim().min(1).max(500),
          transliteration: z.string().max(500).nullable().optional(),
          translation: z.string().trim().min(1).max(1000),
          status: z.enum(["new", "learning", "familiar", "mastered"]),
          learnedAt: timestampSchema.nullable().optional(),
          lastReviewedAt: timestampSchema.nullable().optional(),
          reviewCount: z.number().int().nonnegative().max(1_000_000),
          correctCount: z.number().int().nonnegative().max(1_000_000),
          mistakeCount: z.number().int().nonnegative().max(1_000_000),
          favorite: z.boolean(),
          schedule: z
            .object({
              repetitions: z.number().int().nonnegative(),
              intervalDays: z.number().nonnegative(),
              easeFactor: z.number().min(1.3).max(4),
              dueAt: timestampSchema,
              lastReviewedAt: timestampSchema.optional(),
            })
            .strict(),
        })
        .strict(),
    ).default([]),
    progressEvents: batch(
      z
        .object({
          eventId: z.string().uuid(),
          eventType: z.string().trim().min(1).max(100),
          lessonId: z.string().trim().min(1).max(200).nullable().optional(),
          occurredAt: timestampSchema,
          payload: jsonObjectSchema,
        })
        .strict(),
    ).default([]),
    lessonCompletions: batch(
      z
        .object({
          completionId: z.string().trim().min(1).max(300),
          lessonId: z.string().trim().min(1).max(200),
          completedAt: timestampSchema,
          score: z.number().min(0).max(100).nullable().optional(),
          metadata: jsonObjectSchema,
        })
        .strict(),
    ).default([]),
    pushSubscriptions: batch(
      z
        .object({
          endpoint: z.string().url().max(4096),
          p256dh: z.string().min(1).max(512),
          auth: z.string().min(1).max(512),
          userAgent: z.string().max(1000).nullable().optional(),
          expiresAt: timestampSchema.nullable().optional(),
        })
        .strict(),
    ).default([]),
    reminderDeliveries: batch(
      z
        .object({
          channel: z.enum(["push", "email"]),
          localDate: localDateSchema,
          status: z.enum(["pending", "sent", "failed", "skipped"]),
          providerMessageId: z.string().max(1000).nullable().optional(),
          attemptedAt: timestampSchema.nullable().optional(),
          deliveredAt: timestampSchema.nullable().optional(),
          error: z.string().max(5000).nullable().optional(),
        })
        .strict(),
    ).default([]),
  })
  .strict()
  .superRefine((input, context) => {
    const checks: Array<{
      path: keyof typeof input;
      values: string[];
    }> = [
      {
        path: "vocabulary",
        values: input.vocabulary.map((item) => item.termKey),
      },
      {
        path: "progressEvents",
        values: input.progressEvents.map((item) => item.eventId),
      },
      {
        path: "lessonCompletions",
        values: input.lessonCompletions.map((item) => item.completionId),
      },
      {
        path: "pushSubscriptions",
        values: input.pushSubscriptions.map((item) => item.endpoint),
      },
      {
        path: "reminderDeliveries",
        values: input.reminderDeliveries.map(
          (item) => `${item.channel}:${item.localDate}`,
        ),
      },
    ];

    for (const check of checks) {
      const seen = new Set<string>();
      check.values.forEach((value, index) => {
        if (seen.has(value)) {
          context.addIssue({
            code: "custom",
            message: "Duplicate idempotency key in batch.",
            path: [check.path, index],
          });
        }
        seen.add(value);
      });
    }
  });

export type SyncRequest = z.infer<typeof syncRequestSchema>;
