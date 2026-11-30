import { LessonPlayer } from "@/components/lesson-player";
import { lessonsWithItems } from "@/content";
import { notFound } from "next/navigation";

export const instant = false;

export function generateStaticParams() {
  return lessonsWithItems.map((lesson) => ({ lessonId: lesson.id }));
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = lessonsWithItems.find((item) => item.id === lessonId);
  if (!lesson) notFound();
  return <LessonPlayer lesson={lesson} />;
}
