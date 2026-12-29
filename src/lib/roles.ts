/**
 * Roles allowed into the /admin shell. Shared by middleware and the admin
 * layout so the two gates can never disagree about who counts as staff.
 */
export const STAFF_ROLES: readonly string[] = ["ADMIN", "TUTOR"];

export const ADMIN_HOME = "/admin";

/**
 * Where staff land when they choose "View as student". The preview is the real
 * learner course and lesson pages, not a copy, so it cannot drift from them.
 */
export const STUDENT_PREVIEW_HOME = "/dashboard/courses";

/** Learner routes staff may open without having onboarded as a learner. */
export function isStudentPreviewPath(pathname: string): boolean {
  return (
    pathname === STUDENT_PREVIEW_HOME ||
    pathname.startsWith(`${STUDENT_PREVIEW_HOME}/`)
  );
}

export function isStaffRole(role: string | null | undefined): boolean {
  return role !== null && role !== undefined && STAFF_ROLES.includes(role);
}
