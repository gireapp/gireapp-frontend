import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { getSessionMock, serverApiClientMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  serverApiClientMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/session", () => ({ getSession: getSessionMock }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  serverApiClient: serverApiClientMock,
}));

import LessonPlayerPage from "../page";
import { ApiError } from "@/lib/api-client";

const LESSON_PAGE = {
  lesson: {
    title: "Velocity",
    contentType: "TEXT",
    content: "Speed with a direction.",
    mediaUrl: null,
    estimatedMinutes: 5,
  },
  module: { id: "module-1", title: "Motion" },
  nextLessonId: "lesson-2",
  prevLessonId: null,
  allLessonsCount: 2,
  currentIndex: 0,
  isCompleted: false,
};

const render = () =>
  LessonPlayerPage({
    params: Promise.resolve({ courseId: "course-1", lessonId: "lesson-1" }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  getSessionMock.mockResolvedValue({ userId: "learner-1", role: "STUDENT" });
});

describe("LessonPlayerPage", () => {
  it("asks for a fresh lesson every time, so learners see edits at once", async () => {
    serverApiClientMock.mockResolvedValue({ data: LESSON_PAGE, status: 200 });

    const html = renderToStaticMarkup(await render());

    expect(html).toContain("Speed with a direction.");
    expect(serverApiClientMock).toHaveBeenCalledWith(
      "/api/courses/course-1/lessons/lesson-1",
      { cache: "no-store" },
    );
  });

  it.each([
    [401, "redirect:/login"],
    [403, "redirect:/dashboard/courses/course-1"],
    [404, "notFound"],
  ])("answers a %i from the backend with %s", async (status, outcome) => {
    serverApiClientMock.mockRejectedValue(new ApiError("refused", status));

    await expect(render()).rejects.toThrow(outcome);
  });

  it.each([429, 500])(
    "shows the error screen, not a missing page, on a %i",
    async (status) => {
      serverApiClientMock.mockRejectedValue(new ApiError("busy", status));

      await expect(render()).rejects.toThrow("busy");
    },
  );
});
