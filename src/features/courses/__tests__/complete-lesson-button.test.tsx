// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { completeMock, pushMock, toastMock } = vi.hoisted(() => ({
  completeMock: vi.fn(),
  pushMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/features/courses/actions", () => ({
  completeLessonAction: completeMock,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: toastMock }));

import { CompleteLessonButton } from "@/features/courses/complete-lesson-button";

const NEXT_LESSON = "/dashboard/courses/course-1/lessons/lesson-2";

function renderButton(
  props: { nextLessonUrl?: string; isCompleted?: boolean } = {},
) {
  render(
    <CompleteLessonButton
      courseId="course-1"
      lessonId="lesson-1"
      isCompleted={false}
      {...props}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  completeMock.mockResolvedValue({ success: true });
});

describe("CompleteLessonButton", () => {
  it("completes the lesson and opens the next one", async () => {
    renderButton({ nextLessonUrl: NEXT_LESSON });

    await userEvent.click(screen.getByRole("button", { name: "Next Lesson" }));

    expect(completeMock).toHaveBeenCalledWith("course-1", "lesson-1");
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(NEXT_LESSON));
  });

  it("returns to the course after the last lesson", async () => {
    renderButton();

    await userEvent.click(
      screen.getByRole("button", { name: "Mark as Complete" }),
    );

    await waitFor(() =>
      expect(pushMock).toHaveBeenCalledWith("/dashboard/courses/course-1"),
    );
  });

  it("stays on the lesson when completing it fails", async () => {
    completeMock.mockResolvedValue({ success: false, error: "Not enrolled" });
    renderButton({ nextLessonUrl: NEXT_LESSON });

    await userEvent.click(screen.getByRole("button", { name: "Next Lesson" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Not enrolled"),
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("links straight on when the lesson is already complete", () => {
    renderButton({ nextLessonUrl: NEXT_LESSON, isCompleted: true });

    expect(
      screen.getByRole("link", { name: "Next Lesson" }).getAttribute("href"),
    ).toBe(NEXT_LESSON);
  });
});
