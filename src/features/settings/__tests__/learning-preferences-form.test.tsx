// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { updatePreferencesMock, refreshMock } = vi.hoisted(() => ({
  updatePreferencesMock: vi.fn(),
  refreshMock: vi.fn(),
}));

vi.mock("@/features/settings/actions", () => ({
  updateLearningPreferencesAction: updatePreferencesMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import { LearningPreferencesForm } from "@/features/settings/learning-preferences-form";

beforeEach(() => {
  vi.clearAllMocks();
  updatePreferencesMock.mockResolvedValue({ success: true });
});

function renderForm(
  overrides: Partial<React.ComponentProps<typeof LearningPreferencesForm>> = {},
) {
  render(
    <LearningPreferencesForm
      academicLevel="SECONDARY"
      department="Science"
      moodTheme="focused"
      {...overrides}
    />,
  );
}

describe("LearningPreferencesForm — what it shows", () => {
  it("shows the track, department and mood already on the account", () => {
    renderForm();

    expect(screen.getByText("Secondary")).toBeInTheDocument();
    expect(screen.getByText("Science")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Focused/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("offers no way to change the track or department", () => {
    renderForm();

    expect(
      screen.queryByRole("button", {
        name: /Secondary|Tertiary|Professional|Science|Business/,
      }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Tertiary")).not.toBeInTheDocument();
  });

  it("points a learner on the wrong track to support", () => {
    renderForm();

    expect(
      screen.getByRole("link", { name: "Contact support" }),
    ).toHaveAttribute("href", "/dashboard/support");
  });

  it("cannot be saved when the account has no track", () => {
    renderForm({ academicLevel: null, department: null });

    expect(screen.getAllByText("Not set")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeDisabled();
  });
});

describe("LearningPreferencesForm — saving", () => {
  it("submits the new mood with the track and department unchanged", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: /Relaxed/ }));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(updatePreferencesMock).toHaveBeenCalled());
    const call = updatePreferencesMock.mock.calls[0];
    if (!call) throw new Error("the action was never called");
    const formData = call[1] as FormData;
    expect(formData.get("academicLevel")).toBe("SECONDARY");
    expect(formData.get("department")).toBe("Science");
    expect(formData.get("moodTheme")).toBe("relaxed");
  });

  it("confirms the save and refreshes the page", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(refreshMock).toHaveBeenCalled());
    expect(await screen.findByRole("status")).toHaveTextContent(
      /Preferences saved/i,
    );
  });

  it("shows the refusal when the API will not change the track", async () => {
    updatePreferencesMock.mockResolvedValue({
      success: false,
      error: "Please contact support.",
    });
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /contact support/i,
    );
    expect(refreshMock).not.toHaveBeenCalled();
  });
});
