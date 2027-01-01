// ─────────────────────────────────────────────────
// GIREAPP — Lesson Player Page (M3)
// Renders markdown content and tracks completion
// ─────────────────────────────────────────────────

import { getSession } from "@/lib/session";
import { isStaffRole } from "@/lib/roles";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LayoutList } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { API_PATHS, type LessonDetail } from "@gireapp/shared";
import { ApiError, serverApiClient } from "@/lib/api-client";
import {
  CompleteLessonButton,
  NextLessonLink,
} from "@/features/courses/complete-lesson-button";

const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;

type LessonPageData = {
  lesson: Pick<
    LessonDetail,
    "title" | "contentType" | "content" | "mediaUrl" | "estimatedMinutes"
  >;
  module: LessonDetail["module"] | null;
} & Pick<
  LessonDetail,
  | "nextLessonId"
  | "prevLessonId"
  | "allLessonsCount"
  | "currentIndex"
  | "isCompleted"
>;

/**
 * Never cached: an edited lesson has to show at once, and the PDF and video
 * links inside the response expire.
 */
async function getLesson(
  courseId: string,
  lessonId: string,
): Promise<LessonPageData> {
  try {
    const { data } = await serverApiClient<LessonPageData>(
      API_PATHS.COURSES.LESSON(courseId, lessonId),
      { cache: "no-store" },
    );
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.isUnauthorized) redirect("/login");
      if (error.status === HTTP_FORBIDDEN)
        redirect(`/dashboard/courses/${courseId}`);
      if (error.status === HTTP_NOT_FOUND) notFound();
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  await params;
  return { title: `Lesson | GIREAPP` }; // Simplified since we'd need another API call to get just the title
}

export default async function LessonPlayerPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const { courseId, lessonId } = await params;
  const preview = isStaffRole(session.role);

  const data = await getLesson(courseId, lessonId);
  const currentLesson = data.lesson;
  const nextLessonUrl = data.nextLessonId
    ? `/dashboard/courses/${courseId}/lessons/${data.nextLessonId}`
    : undefined;
  const prevLessonUrl = data.prevLessonId
    ? `/dashboard/courses/${courseId}/lessons/${data.prevLessonId}`
    : undefined;
  const currentModule = data.module;
  const isCompleted = data.isCompleted;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* ── Top Navigation ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-border">
        <Link
          href={`/dashboard/courses/${courseId}`}
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <LayoutList className="w-4 h-4 mr-2" />
          Course Overview
        </Link>
        <div className="flex items-center gap-2">
          {prevLessonUrl && (
            <Link
              href={prevLessonUrl}
              className="px-3 py-1.5 text-sm font-medium bg-muted text-muted-foreground rounded hover:bg-muted/80 transition-colors"
            >
              Previous
            </Link>
          )}
          {nextLessonUrl && (
            <Link
              href={nextLessonUrl}
              className="px-3 py-1.5 text-sm font-medium bg-muted text-foreground rounded hover:bg-muted/80 transition-colors inline-flex items-center gap-1"
            >
              Next <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* ── Lesson Header ── */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">
          {currentModule?.title}
        </p>
        <h1 className="text-h2 text-foreground">{currentLesson.title}</h1>
        <p className="text-sm text-muted-foreground">
          Estimated time: {currentLesson.estimatedMinutes} mins
        </p>
      </div>

      {/* ── Lesson Content ── */}
      <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-sm">
        {currentLesson.contentType === "MARKDOWN" ? (
          <div className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-semibold prose-a:text-primary hover:prose-a:underline">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {currentLesson.content}
            </ReactMarkdown>
          </div>
        ) : currentLesson.contentType === "TEXT" ? (
          // Plain text carries no markup, so newlines are the only structure it
          // has — `whitespace-pre-wrap` is what preserves the author's layout.
          <div className="whitespace-pre-wrap font-sans text-[16px] leading-relaxed text-foreground">
            {currentLesson.content}
          </div>
        ) : currentLesson.contentType === "PDF" && currentLesson.mediaUrl ? (
          <div className="aspect-[4/3] w-full border border-border rounded overflow-hidden">
            <iframe
              src={`${currentLesson.mediaUrl}#toolbar=0`}
              className="w-full h-full"
              title={currentLesson.title}
            />
          </div>
        ) : currentLesson.contentType === "VIDEO" && currentLesson.mediaUrl ? (
          <video
            src={currentLesson.mediaUrl}
            controls
            preload="metadata"
            // No download button: the signed URL expires, and a saved copy
            // would sidestep enrolment entirely.
            controlsList="nodownload"
            className="aspect-video w-full rounded bg-black"
          >
            Your browser cannot play this video.
          </video>
        ) : (
          <div className="py-12 text-center text-muted-foreground italic">
            This lesson type is not supported yet or missing content.
          </div>
        )}
      </div>

      {/* ── Bottom Actions ── */}
      <div className="flex items-center justify-between gap-4 pt-6 border-t border-border">
        {preview ? (
          <div className="flex flex-col items-start gap-2">
            {nextLessonUrl && <NextLessonLink href={nextLessonUrl} />}
            <p className="text-sm text-muted-foreground">
              Students mark the lesson complete here.
            </p>
          </div>
        ) : (
          <CompleteLessonButton
            courseId={courseId}
            lessonId={lessonId}
            nextLessonUrl={nextLessonUrl}
            isCompleted={isCompleted}
          />
        )}
        <div className="text-sm text-muted-foreground">
          {data.currentIndex + 1} of {data.allLessonsCount} Lessons
        </div>
      </div>
    </div>
  );
}
