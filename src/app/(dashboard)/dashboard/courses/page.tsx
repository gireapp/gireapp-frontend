// ─────────────────────────────────────────────────
// GIREAPP — Course Listing Page (M3)
// Shows available courses for the user's segment/department
// ─────────────────────────────────────────────────

import { getSession } from "@/lib/session";
import { STUDENT_PREVIEW_HOME, isStaffRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { serverApiClient, ApiError } from "@/lib/api-client";
import { ACADEMIC_LEVELS, API_PATHS } from "@gireapp/shared";
import type { AcademicLevel, CourseListItem } from "@gireapp/shared";
import { TRACK_LABELS } from "@/features/admin/track-labels";
import { cn } from "@/lib/utils";
import { TrackComingSoon } from "@/features/dashboard/track-coming-soon";
import { isTrackComingSoon } from "@/lib/tracks";

export const metadata = {
  title: "Browse Courses | GIREAPP",
};

/** `track` narrows the list for staff only; the backend ignores it otherwise. */
async function getCourses(
  track: AcademicLevel | null,
): Promise<CourseListItem[]> {
  try {
    const { data } = await serverApiClient<CourseListItem[]>(
      track
        ? `${API_PATHS.COURSES.LIST}?level=${track}`
        : API_PATHS.COURSES.LIST,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      redirect("/login");
    }
    return [];
  }
}

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { academicLevel, department } = session;

  const preview = isStaffRole(session.role);

  // If onboarding is incomplete, redirect
  if (!preview && (!academicLevel || !department)) redirect("/onboarding");

  if (!preview && academicLevel && isTrackComingSoon(academicLevel)) {
    return <TrackComingSoon academicLevel={academicLevel} />;
  }

  const { level } = await searchParams;
  const track = preview
    ? (ACADEMIC_LEVELS.find((option) => option === level) ?? null)
    : null;
  const courses = await getCourses(track);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-3">
        <h1 className="text-h2 text-foreground">Available Courses</h1>
        <p className="text-body text-muted-foreground">
          {preview
            ? "Published courses only. Students see just the ones for their own track and department."
            : `Courses tailored for ${academicLevel?.toLowerCase()} students in ${department}.`}
        </p>
        {preview && <TrackFilter current={track} />}
      </div>

      {courses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <BookOpen
                className="w-8 h-8 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <h3 className="text-h4 text-foreground mb-2">
              No courses available yet
            </h3>
            <p className="text-body-sm text-muted-foreground max-w-sm">
              {preview
                ? "Courses appear here once they are published."
                : `We are working hard to bring you the best content. Check back soon for new courses in ${department}.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const isEnrolled = !preview && course.isEnrolled;
            const progress = isEnrolled ? Math.round(course.progress * 100) : 0;
            const totalLessons = course.lessonCount;

            return (
              <Link
                key={course.id}
                href={`/dashboard/courses/${course.id}`}
                className="group block"
              >
                <Card className="h-full overflow-hidden hover:border-primary/50 hover:shadow-lg transition-all duration-300">
                  {/* Thumbnail Placeholder */}
                  <div className="aspect-video w-full bg-muted relative">
                    {course.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-500/10 to-coral-500/10">
                        <BookOpen className="w-12 h-12 text-primary/30" />
                      </div>
                    )}
                    {isEnrolled && (
                      <div className="absolute top-3 right-3">
                        <Badge
                          variant="default"
                          className="bg-primary/90 hover:bg-primary"
                        >
                          Enrolled
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-5 flex flex-col justify-between h-[calc(100%-auto)]">
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Badge
                          variant="outline"
                          className="text-xs font-medium"
                        >
                          {course.department}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {totalLessons}{" "}
                          {totalLessons === 1 ? "lesson" : "lessons"}
                        </span>
                      </div>

                      <h3 className="text-h4 text-foreground group-hover:text-primary transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-body-sm text-muted-foreground line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
                      <span className="text-sm font-medium text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        {isEnrolled ? "Continue Course" : "View Details"}
                        <ArrowRight className="w-4 h-4" />
                      </span>
                      {isEnrolled && progress === 100 && (
                        <Badge variant="success" className="text-xs">
                          Completed
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TrackFilter({ current }: { current: AcademicLevel | null }) {
  const options = [
    { track: null, label: "All tracks", href: STUDENT_PREVIEW_HOME },
    ...ACADEMIC_LEVELS.map((track) => ({
      track,
      label: TRACK_LABELS[track],
      href: `${STUDENT_PREVIEW_HOME}?level=${track}`,
    })),
  ];

  return (
    <nav aria-label="Filter by track" className="flex flex-wrap gap-2">
      {options.map(({ track, label, href }) => (
        <Link
          key={label}
          href={href}
          aria-current={track === current ? "true" : undefined}
          className={cn(
            "rounded-full border border-indigo-800 px-4 py-1.5 font-sans text-[14px] transition-colors",
            track === current
              ? "bg-indigo-800 text-indigo-50"
              : "text-indigo-950 hover:bg-indigo-100",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
