"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeLessonAction } from "@/features/courses/actions";

interface CompleteLessonButtonProps {
  courseId: string;
  lessonId: string;
  nextLessonUrl?: string;
  isCompleted: boolean;
}

export function NextLessonLink({ href }: { href: string }) {
  return (
    <Button asChild>
      <Link href={href}>
        Next Lesson
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  );
}

export function CompleteLessonButton({
  courseId,
  lessonId,
  nextLessonUrl,
  isCompleted,
}: CompleteLessonButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const handleComplete = async () => {
    setIsPending(true);
    const result = await completeLessonAction(courseId, lessonId);

    if (!result.success) {
      toast.error(result.error ?? "Failed to complete lesson");
      setIsPending(false);
      return;
    }

    toast.success("Lesson completed!");
    router.push(nextLessonUrl ?? `/dashboard/courses/${courseId}`);
    router.refresh();
  };

  if (isCompleted) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="outline"
          disabled
          className="border-success/30 bg-success/5 text-success"
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Completed
        </Button>
        {nextLessonUrl && <NextLessonLink href={nextLessonUrl} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        onClick={handleComplete}
        disabled={isPending}
        className="self-start"
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Completing...
          </>
        ) : nextLessonUrl ? (
          <>
            Next Lesson
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </>
        ) : (
          "Mark as Complete"
        )}
      </Button>
      {nextLessonUrl && (
        <p className="text-sm text-muted-foreground">
          This also marks the lesson as complete.
        </p>
      )}
    </div>
  );
}
