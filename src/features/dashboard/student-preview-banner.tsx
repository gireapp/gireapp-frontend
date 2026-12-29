import Link from "next/link";
import { ArrowLeft, Eye } from "lucide-react";
import { ADMIN_HOME } from "@/lib/roles";

/** Sits above every learner page while staff view as a student. */
export function StudentPreviewBanner() {
  return (
    <aside
      aria-label="Student preview"
      className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-indigo-200 bg-indigo-100 px-4 py-3 md:px-6"
    >
      <p className="flex items-center gap-2 font-sans text-[14px] text-indigo-950">
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        Viewing as a student. Enrolling and quizzes are turned off.
      </p>
      <Link
        href={ADMIN_HOME}
        className="flex items-center gap-2 font-sans text-[14px] font-medium text-indigo-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Admin Portal
      </Link>
    </aside>
  );
}
