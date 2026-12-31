import { describe, it, expect } from "vitest";
import { formatCourseLength } from "@/features/courses/course-length";

describe("formatCourseLength", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [60, "1h 0m"],
    [95, "1h 35m"],
    [119, "1h 59m"],
  ])("shows %i minutes as %s", (minutes, label) => {
    expect(formatCourseLength(minutes)).toBe(label);
  });
});
