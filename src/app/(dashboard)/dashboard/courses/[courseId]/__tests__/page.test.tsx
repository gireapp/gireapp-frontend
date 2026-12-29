import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { CourseDetail } from "@gireapp/shared";

const { redirectMock, notFoundMock, getSessionMock, serverApiClientMock } =
  vi.hoisted(() => ({
    redirectMock: vi.fn((url: string) => {
      throw new Error(`redirect:${url}`);
    }),
    notFoundMock: vi.fn(() => {
      throw new Error("notFound");
    }),
    getSessionMock: vi.fn(),
    serverApiClientMock: vi.fn(),
  }));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  notFound: notFoundMock,
}));
vi.mock("@/lib/session", () => ({ getSession: getSessionMock }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  serverApiClient: serverApiClientMock,
}));

import CourseOverviewPage from "../page";
import { ApiError } from "@/lib/api-client";

const SCIENCE_LEARNER = {
  userId: "learner-1",
  role: "STUDENT",
  academicLevel: "SECONDARY",
  department: "Science",
};

const ARTS_COURSE: CourseDetail = {
  id: "course-1",
  title: "Literature in English",
  description: "",
  academicLevel: "SECONDARY",
  department: "Arts",
  thumbnailUrl: null,
  published: true,
  isEnrolled: true,
  progress: 0.5,
  modules: [],
  quizzes: [],
};

const render = () =>
  CourseOverviewPage({ params: Promise.resolve({ courseId: "course-1" }) });

beforeEach(() => {
  vi.clearAllMocks();
  getSessionMock.mockResolvedValue(SCIENCE_LEARNER);
});

describe("CourseOverviewPage", () => {
  it("opens a course from another department when the backend allows it", async () => {
    // A learner who moved from Arts to Science keeps the Arts course they
    // started; the backend decides, and the page must not bounce them.
    serverApiClientMock.mockResolvedValue({ data: ARTS_COURSE, status: 200 });

    await expect(render()).resolves.toBeTruthy();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("shows not found when the backend refuses the course", async () => {
    serverApiClientMock.mockRejectedValue(
      new ApiError("Course not found.", 404),
    );

    await expect(render()).rejects.toThrow("notFound");
  });

  it("lets staff open lessons without enrolling, but not quizzes", async () => {
    getSessionMock.mockResolvedValue({
      userId: "admin-1",
      role: "ADMIN",
      academicLevel: null,
      department: null,
    });
    serverApiClientMock.mockResolvedValue({
      data: {
        ...ARTS_COURSE,
        isEnrolled: false,
        progress: 0,
        modules: [
          {
            id: "module-1",
            title: "Module 1",
            order: 0,
            lessons: [
              {
                id: "lesson-1",
                title: "Poetry",
                contentType: "TEXT",
                estimatedMinutes: 5,
                order: 0,
                isCompleted: false,
              },
            ],
          },
        ],
        quizzes: [
          {
            id: "quiz-1",
            title: "Poetry quiz",
            difficulty: null,
            timeLimitMin: 10,
            questionCount: 2,
            history: { attemptCount: 0, bestScore: null, passed: false },
          },
        ],
      },
      status: 200,
    });

    const html = renderToStaticMarkup(await render());

    expect(html).toContain("/dashboard/courses/course-1/lessons/lesson-1");
    expect(html).toContain("Poetry quiz");
    expect(html).not.toContain("/dashboard/quizzes/");
  });

  it("sends a signed-out visitor to login", async () => {
    getSessionMock.mockResolvedValue(null);

    await expect(render()).rejects.toThrow("redirect:/login");
  });
});
