import { describe, it, expect } from "vitest";
import { isTrackComingSoon } from "@/lib/tracks";

describe("isTrackComingSoon", () => {
  it("keeps Secondary open for the Secondary-first launch", () => {
    expect(isTrackComingSoon("SECONDARY")).toBe(false);
  });

  it.each(["TERTIARY", "PROFESSIONAL"] as const)(
    "marks %s as coming soon",
    (academicLevel) => {
      expect(isTrackComingSoon(academicLevel)).toBe(true);
    },
  );
});
