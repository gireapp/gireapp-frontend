// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrackComingSoon } from "@/features/dashboard/track-coming-soon";

describe("TrackComingSoon", () => {
  it("names the learner's track and says it is coming soon", () => {
    render(<TrackComingSoon academicLevel="TERTIARY" />);

    expect(
      screen.getByRole("heading", {
        name: "Tertiary courses are coming soon",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });

  it("points a learner who wants the open Secondary track to support", () => {
    render(<TrackComingSoon academicLevel="PROFESSIONAL" />);

    expect(
      screen.getByRole("link", {
        name: /contact support to switch to the secondary track/i,
      }),
    ).toHaveAttribute("href", "/dashboard/support");
  });
});
