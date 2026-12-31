"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import {
  importQuestions,
  questionLimitProblem,
  type ImportedQuestion,
} from "@/features/admin/question-import";
import { SECONDARY_BUTTON_CLASSNAME } from "@/features/admin/quiz-button-styles";

const TEMPLATE_URL = "/templates/quiz-questions-template.xlsx";
const MAX_PROBLEMS_SHOWN = 10;

type Outcome =
  | { status: "added"; count: number }
  | { status: "rejected"; problems: string[] };

export function QuizQuestionUpload({
  withExisting,
  onImport,
}: {
  /** The quiz's full question list if these were added, to check its size. */
  withExisting: (imported: ImportedQuestion[]) => ImportedQuestion[];
  onImport: (questions: ImportedQuestion[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [isReading, setIsReading] = useState(false);

  const upload = async (file: File) => {
    setIsReading(true);
    setOutcome(null);
    try {
      const { questions, problems } = await importQuestions(file);
      const limitProblem = questionLimitProblem(withExisting(questions));
      const allProblems = limitProblem
        ? [...problems, `${limitProblem}.`]
        : problems;

      if (allProblems.length > 0) {
        setOutcome({ status: "rejected", problems: allProblems });
        return;
      }
      onImport(questions);
      setOutcome({ status: "added", count: questions.length });
    } catch {
      setOutcome({
        status: "rejected",
        problems: ["The file could not be read. Try saving it again."],
      });
    } finally {
      setIsReading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded border border-dashed border-indigo-500 p-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-heading text-[16px] font-bold text-indigo-950">
          Upload questions from Excel or CSV
        </h3>
        <p className="font-sans text-[14px] text-indigo-800">
          Fill in the template with one question per row. Uploaded questions are
          added below, so you can check them before saving.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <a href={TEMPLATE_URL} download className={SECONDARY_BUTTON_CLASSNAME}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download template
        </a>
        <button
          type="button"
          disabled={isReading}
          onClick={() => inputRef.current?.click()}
          className={SECONDARY_BUTTON_CLASSNAME}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {isReading ? "Reading file…" : "Upload questions"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          aria-label="Questions file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared so choosing the same file again, once fixed, still fires.
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
      </div>

      {outcome?.status === "added" && (
        <p role="status" className="font-sans text-[14px] text-indigo-950">
          {outcome.count === 1
            ? "1 question added."
            : `${outcome.count} questions added.`}{" "}
          Check them below, then save the quiz.
        </p>
      )}
      {outcome?.status === "rejected" && (
        <UploadProblems problems={outcome.problems} />
      )}
    </div>
  );
}

function UploadProblems({ problems }: { problems: string[] }) {
  const hiddenCount = problems.length - MAX_PROBLEMS_SHOWN;
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded border border-red-600 bg-red-50 px-4 py-3 font-sans text-[14px] text-red-700"
    >
      <p>No questions were added. Fix the file and upload it again.</p>
      <ul className="list-disc pl-5">
        {problems.slice(0, MAX_PROBLEMS_SHOWN).map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
      {hiddenCount > 0 && <p>And {hiddenCount} more.</p>}
    </div>
  );
}
