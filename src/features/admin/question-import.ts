import { saveQuizSchema, type SaveQuizRequest } from "@gireapp/shared";
import { readCsvRows } from "@/features/admin/csv-rows";
import { choiceLetter } from "@/features/admin/quiz-draft";
import { UnreadableFileError, type SheetRow } from "@/features/admin/sheet-row";
import { readXlsxRows } from "@/features/admin/xlsx-rows";

export type ImportedQuestion = SaveQuizRequest["questions"][number];

export type QuestionImport = {
  questions: ImportedQuestion[];
  /** Everything to fix in the file. Nothing should be added while any remain. */
  problems: string[];
};

const MAX_FILE_MEGABYTES = 5;
const MAX_FILE_BYTES = MAX_FILE_MEGABYTES * 1024 * 1024;
const DEFAULT_POINTS = 1;

const COLUMN_LABELS = {
  question: "Question",
  optionA: "Option A",
  optionB: "Option B",
  optionC: "Option C",
  optionD: "Option D",
  correctAnswer: "Correct answer",
  explanation: "Explanation",
  points: "Points",
} as const;

type Column = keyof typeof COLUMN_LABELS;
type ColumnPositions = Partial<Record<Column, number>>;

const COLUMNS = Object.keys(COLUMN_LABELS) as Column[];
const OPTION_COLUMNS = ["optionA", "optionB", "optionC", "optionD"] as const;

const questionsSchema = saveQuizSchema.innerType().shape.questions;

function normaliseHeading(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z]/g, "");
}

function columnPositions(row: SheetRow): ColumnPositions {
  const headings = row.cells.map(normaliseHeading);
  const positions: ColumnPositions = {};
  for (const column of COLUMNS) {
    const position = headings.indexOf(normaliseHeading(COLUMN_LABELS[column]));
    if (position !== -1) positions[column] = position;
  }
  return positions;
}

function isBlankRow(row: SheetRow): boolean {
  return row.cells.every((cell) => cell === "");
}

function correctLetter(answer: string): string | null {
  return (
    answer.match(/^(?:option\s*)?([a-d])[.)]?$/i)?.[1]?.toUpperCase() ?? null
  );
}

function parseRow(
  row: SheetRow,
  positions: ColumnPositions,
): { question: ImportedQuestion; problems: string[] } {
  const cell = (column: Column): string => {
    const position = positions[column];
    return position === undefined ? "" : (row.cells[position] ?? "");
  };
  const problems: string[] = [];

  for (const column of COLUMNS) {
    const position = positions[column];
    if (position !== undefined && row.dateColumns.includes(position)) {
      problems.push(
        `Excel changed ${COLUMN_LABELS[column]} into a date. Format the cell as Text and type it again`,
      );
    }
  }

  const answer = correctLetter(cell("correctAnswer"));
  const choices = OPTION_COLUMNS.map((column, index) => ({
    text: cell(column),
    isCorrect: choiceLetter(index) === answer,
  })).filter((choice) => choice.text !== "");

  if (cell("question") === "") problems.push("Question is empty");
  if (answer === null) {
    problems.push("Correct answer must be A, B, C or D");
  } else if (!choices.some((choice) => choice.isCorrect)) {
    problems.push(`Correct answer is ${answer}, but Option ${answer} is empty`);
  }

  const question: ImportedQuestion = {
    text: cell("question"),
    explanation: cell("explanation") || null,
    points: cell("points") === "" ? DEFAULT_POINTS : Number(cell("points")),
    choices,
  };
  const checked = questionsSchema.element.safeParse(question);
  if (!checked.success) {
    problems.push(
      ...checked.error.issues.map(({ path, message }) =>
        path[0] === "points"
          ? pointsProblem(question.points, message)
          : message,
      ),
    );
  }

  return { question, problems: [...new Set(problems)] };
}

function pointsProblem(points: number, message: string): string {
  return Number.isNaN(points) ? "Points must be a number" : message;
}

export function parseQuestionRows(rows: SheetRow[]): QuestionImport {
  const [header, ...body] = rows.filter((row) => !isBlankRow(row));
  if (!header) return { questions: [], problems: ["The file is empty."] };

  const positions = columnPositions(header);
  const missing = COLUMNS.filter((column) => positions[column] === undefined);
  if (missing.length > 0) {
    const labels = missing.map((column) => COLUMN_LABELS[column]).join(", ");
    return {
      questions: [],
      problems: [
        `The first row must contain the column headings. Missing: ${labels}.`,
      ],
    };
  }
  if (body.length === 0) {
    return { questions: [], problems: ["The file has no questions in it."] };
  }

  const parsed = body.map((row) => ({ row, ...parseRow(row, positions) }));
  return {
    questions: parsed.map(({ question }) => question),
    problems: parsed.flatMap(({ row, problems }) =>
      problems.map((problem) => `Row ${row.number}: ${problem}.`),
    ),
  };
}

/** The shared schema's own message when a quiz would hold too many questions. */
export function questionLimitProblem(
  questions: ImportedQuestion[],
): string | null {
  const result = questionsSchema.safeParse(questions);
  if (result.success) return null;
  return (
    result.error.issues.find((issue) => issue.path.length === 0)?.message ??
    null
  );
}

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

const ZIP_SIGNATURE = [0x50, 0x4b];
const LEGACY_EXCEL_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0];

async function readRows(file: File): Promise<SheetRow[]> {
  if (file.size > MAX_FILE_BYTES) {
    throw new UnreadableFileError(
      `This file is larger than ${MAX_FILE_MEGABYTES} MB. Remove any pictures and upload it again.`,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (startsWith(bytes, ZIP_SIGNATURE)) return readXlsxRows(bytes);
  if (startsWith(bytes, LEGACY_EXCEL_SIGNATURE)) {
    throw new UnreadableFileError(
      "This file is password-protected or in the old .xls format. Save it as an unprotected Excel workbook (.xlsx) and upload it again.",
    );
  }
  return readCsvRows(bytes);
}

export async function importQuestions(file: File): Promise<QuestionImport> {
  try {
    return parseQuestionRows(await readRows(file));
  } catch (error) {
    if (error instanceof UnreadableFileError) {
      return { questions: [], problems: [error.message] };
    }
    throw error;
  }
}
