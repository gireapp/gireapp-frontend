// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { getPendingVerificationEmailMock } = vi.hoisted(() => ({
  getPendingVerificationEmailMock: vi.fn(),
}));

vi.mock("@/lib/pending-verification", () => ({
  getPendingVerificationEmail: getPendingVerificationEmailMock,
}));

vi.mock("@/features/auth/resend-verification-panel", () => ({
  ResendVerificationPanel: ({ email }: { email: string }) => (
    <div data-testid="resend-panel">Resend for {email}</div>
  ),
}));

import CheckEmailPage from "../page";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CheckEmailPage", () => {
  it("shows success confirmation when registration email is present", async () => {
    getPendingVerificationEmailMock.mockResolvedValue("test@example.com");

    const ui = await CheckEmailPage();
    render(ui);

    expect(
      screen.getByRole("heading", { name: "Account created successfully!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/We sent a verification link to test@example\.com/),
    ).toBeInTheDocument();
  });

  it("falls back to generic inbox prompt when no pending email is stored", async () => {
    getPendingVerificationEmailMock.mockResolvedValue(null);

    const ui = await CheckEmailPage();
    render(ui);

    expect(
      screen.getByRole("heading", { name: "Check your inbox" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Account created successfully/i),
    ).not.toBeInTheDocument();
  });
});
