import { LessonPlayer } from "@/components/lesson-player";
import { lessonsWithItems } from "@/content";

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
  if (!lesson) {
    return (
      <main className="page">
        <h1 className="text-2xl font-black">Lesson not found</h1>
      </main>
    );
  }
  return <LessonPlayer lesson={lesson} />;
}
