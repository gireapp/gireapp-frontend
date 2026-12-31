// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  importQuestions,
  questionLimitProblem,
} from "@/features/admin/question-import";

const HEADINGS =
  "Question,Option A,Option B,Option C,Option D,Correct answer,Explanation,Points";
const COLUMN_LETTERS = "ABCDEFGH";

function fileOf(content: Uint8Array | string, name = "questions.csv"): File {
  const bytes = Uint8Array.from(Buffer.from(content));
  const file = new File([bytes], name);
  return file;
}

function importCsv(...rows: string[]) {
  return importQuestions(fileOf([HEADINGS, ...rows].join("\r\n")));
}

function zipOf(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const content = deflateRawSync(Buffer.from(text));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(content.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(local, Buffer.from(name), content);
    directory.push(entry, Buffer.from(name));
    offset += local.length + name.length + content.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...directory, end]);
}

/** A workbook with one question row, given as the inner XML of each cell. */
function workbook(cells: Record<string, string>, sharedStrings = ""): File {
  const headingCells = HEADINGS.split(",")
    .map(
      (heading, index) =>
        `<c r="${COLUMN_LETTERS[index]}1" t="inlineStr"><is><t>${heading}</t></is></c>`,
    )
    .join("");
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const relationships =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  return fileOf(
    zipOf({
      "xl/workbook.xml": `<workbook xmlns="${main}" xmlns:r="${relationships}"><sheets><sheet name="Q" sheetId="1" r:id="rId7"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId7" Target="worksheets/sheet1.xml"/></Relationships>`,
      "xl/sharedStrings.xml": `<sst xmlns="${main}">${sharedStrings}</sst>`,
      "xl/styles.xml": `<styleSheet xmlns="${main}"><cellXfs><xf numFmtId="0"/><xf numFmtId="16"/><xf numFmtId="9"/></cellXfs></styleSheet>`,
      "xl/worksheets/sheet1.xml": `<worksheet xmlns="${main}"><sheetData><row r="1">${headingCells}</row><row r="4">${Object.values(cells).join("")}</row></sheetData></worksheet>`,
    }),
    "questions.xlsx",
  );
}

function textCell(reference: string, text: string): string {
  return `<c r="${reference}" t="inlineStr"><is><t>${text}</t></is></c>`;
}

const VALID_CELLS = {
  question: textCell("A4", "What is the value of g?"),
  optionA: `<c r="B4"><v>9.8100000000000005</v></c>`,
  optionB: `<c r="C4" s="2"><v>0.5</v></c>`,
  correctAnswer: textCell("F4", "A"),
  points: `<c r="H4"><v>2</v></c>`,
};

describe("importQuestions — CSV", () => {
  it("reads every field of a question", async () => {
    const result = await importCsv(
      '"Force, mass and ""a""?",1 N,2 N,3 N,4 N,c,"Because\nF = ma",2',
    );

    expect(result).toEqual({
      problems: [],
      questions: [
        {
          text: 'Force, mass and "a"?',
          explanation: "Because\nF = ma",
          points: 2,
          choices: [
            { text: "1 N", isCorrect: false },
            { text: "2 N", isCorrect: false },
            { text: "3 N", isCorrect: true },
            { text: "4 N", isCorrect: false },
          ],
        },
      ],
    });
  });

  it("allows a two-option question and defaults the points", async () => {
    const { questions } = await importCsv("Weight is a force,True,False,,,A,,");

    expect(questions).toEqual([
      {
        text: "Weight is a force",
        explanation: null,
        points: 1,
        choices: [
          { text: "True", isCorrect: true },
          { text: "False", isCorrect: false },
        ],
      },
    ]);
  });

  it("names the row and the reason for each problem", async () => {
    const { problems } = await importCsv(
      "What is force?,Push,Pull,,,D,,1",
      ",,,,,,,",
      ",Push,Pull,,,Push,,lots",
    );

    expect(problems).toEqual([
      "Row 2: Correct answer is D, but Option D is empty.",
      "Row 4: Question is empty.",
      "Row 4: Correct answer must be A, B, C or D.",
      "Row 4: Points must be a number.",
    ]);
  });

  it("says which headings are missing", async () => {
    const { problems } = await importQuestions(
      fileOf(
        "Question,Option A,Option B,Option C,Option D,Points\nQ,1,2,3,4,1",
      ),
    );

    expect(problems).toEqual([
      "The first row must contain the column headings. Missing: Correct answer, Explanation.",
    ]);
  });

  it("refuses an encoding that loses symbols", async () => {
    const latin1 = Buffer.from(`${HEADINGS}\n10²,1,2,,,A,,1`, "latin1");

    const { questions, problems } = await importQuestions(fileOf(latin1));

    expect(questions).toEqual([]);
    expect(problems[0]).toContain("CSV UTF-8");
  });
});

describe("importQuestions — Excel", () => {
  it("reads numbers and percentages the way they were typed", async () => {
    const { questions, problems } = await importQuestions(
      workbook(VALID_CELLS),
    );

    expect(problems).toEqual([]);
    expect(questions[0]).toMatchObject({
      points: 2,
      choices: [
        { text: "9.81", isCorrect: true },
        { text: "50%", isCorrect: false },
      ],
    });
  });

  it("keeps powers and subscripts that Excel stores as formatting", async () => {
    const run = (text: string, align?: string) =>
      `<r>${align ? `<rPr><vertAlign val="${align}"/></rPr>` : ""}<t>${text}</t></r>`;
    const file = workbook(
      { ...VALID_CELLS, question: `<c r="A4" t="s"><v>0</v></c>` },
      `<si>${run("Is 10")}${run("-3", "superscript")}${run(" kg of H")}${run("2", "subscript")}${run("O e")}${run("x", "superscript")}</si>`,
    );

    const { questions } = await importQuestions(file);

    expect(questions[0]?.text).toBe("Is 10⁻³ kg of H₂O e^(x)");
  });

  it("catches an answer Excel turned into a date", async () => {
    const { problems } = await importQuestions(
      workbook({ ...VALID_CELLS, optionA: `<c r="B4" s="1"><v>46054</v></c>` }),
    );

    expect(problems).toEqual([
      "Row 4: Excel changed Option A into a date. Format the cell as Text and type it again.",
    ]);
  });

  it("explains a damaged file", async () => {
    const { problems } = await importQuestions(fileOf("PK nonsense"));

    expect(problems[0]).toContain("could not be opened");
  });

  it("recognises the headings in the template we hand out", async () => {
    const template = readFileSync(
      "public/templates/quiz-questions-template.xlsx",
    );

    expect(await importQuestions(fileOf(template))).toEqual({
      questions: [],
      problems: ["The file has no questions in it."],
    });
  });
});

describe("questionLimitProblem", () => {
  it("accepts 100 questions and refuses 101", async () => {
    const rows = Array.from(
      { length: 101 },
      (_, index) => `Question ${index},1,2,3,4,A,,1`,
    );
    const { questions } = await importCsv(...rows);

    expect(questionLimitProblem(questions.slice(0, 100))).toBeNull();
    expect(questionLimitProblem(questions)).toContain("at most 100");
  });
});
