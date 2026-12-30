import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import type { AcademicLevel } from "@gireapp/shared";
import { ComingSoonTag } from "@/components/shared/coming-soon-tag";
import { TRACK_LABELS } from "@/features/admin/track-labels";

const SUPPORT_HREF = "/dashboard/support";

export function TrackComingSoon({
  academicLevel,
}: {
  academicLevel: AcademicLevel;
}) {
  const track = TRACK_LABELS[academicLevel];

  return (
    <section
      aria-labelledby="track-coming-soon-heading"
      className="mx-auto flex max-w-2xl flex-col items-center gap-5 rounded-2xl border border-indigo-100 bg-card px-6 py-12 text-center animate-fade-in md:px-10"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
        <Sparkles className="h-7 w-7 text-indigo-500" aria-hidden="true" />
      </span>
      <ComingSoonTag />
      <h1
        id="track-coming-soon-heading"
        className="font-heading text-2xl font-bold text-indigo-950 md:text-3xl"
      >
        {track} courses are coming soon
      </h1>
      <p className="max-w-md text-body text-muted-foreground">
        We&apos;re launching with Secondary school content for WAEC, JAMB and
        NECO, and building {track} courses next. Your account is all set, and
        your courses will appear here as soon as they&apos;re published.
      </p>
      <p className="max-w-md text-body-sm text-muted-foreground">
        Preparing for a secondary school exam?
      </p>
      <Link
        href={SUPPORT_HREF}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        Contact support to switch to the Secondary track
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
