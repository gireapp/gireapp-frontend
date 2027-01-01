const MINUTES_PER_HOUR = 60;

/** "1h 35m", or just "45m" for a course under an hour. */
export function formatCourseLength(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  return hours === 0 ? `${minutes}m` : `${hours}h ${minutes}m`;
}
