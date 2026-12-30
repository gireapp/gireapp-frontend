import type { AcademicLevel } from "@gireapp/shared";

/**
 * Tracks with content live. Launch is Secondary-first (WAEC, JAMB, NECO), but
 * learners on the other tracks may still sign up: they see "Coming soon"
 * rather than an empty course list that reads like a bug. Add a track here
 * when its courses are published.
 */
const OPEN_TRACKS: readonly AcademicLevel[] = ["SECONDARY"];

export function isTrackComingSoon(academicLevel: AcademicLevel): boolean {
  return !OPEN_TRACKS.includes(academicLevel);
}
