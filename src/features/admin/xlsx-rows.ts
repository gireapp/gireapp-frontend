import { UnreadableFileError, type SheetRow } from "@/features/admin/sheet-row";
import { openZip, type ZipTextReader } from "@/features/admin/zip-entries";

const RELATIONSHIPS_NAMESPACE =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const BUILT_IN_DATE_FORMATS = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47,
]);
const BUILT_IN_PERCENT_FORMATS = new Set([9, 10]);

const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  "−": "⁻",
  "–": "⁻",
  n: "ⁿ",
};
const SUBSCRIPTS: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
  "−": "₋",
  "–": "₋",
};

type CellFormat = "plain" | "date" | "percent";
type CellValue = { text: string; isDate: boolean };

function elements(parent: Document | Element, name: string): Element[] {
  return Array.from(parent.getElementsByTagNameNS("*", name));
}

async function readXml(
  readText: ZipTextReader,
  name: string,
): Promise<Document | null> {
  const text = await readText(name);
  return text === null
    ? null
    : new DOMParser().parseFromString(text, "application/xml");
}

/**
 * Quiz text is stored without formatting, so a raised 2 in "10²" would become
 * "102". Raised and lowered characters are swapped for ones that keep their
 * position, and anything without such a character is marked with ^ or _.
 */
function shiftedText(
  text: string,
  characters: Record<string, string>,
  marker: string,
): string {
  if (text.trim() === "") return text;
  const shifted = Array.from(text, (character) => characters[character]);
  return shifted.every((character) => character !== undefined)
    ? shifted.join("")
    : `${marker}(${text})`;
}

function runText(run: Element): string {
  const text = elements(run, "t")
    .map((node) => node.textContent ?? "")
    .join("");
  switch (elements(run, "vertAlign")[0]?.getAttribute("val")) {
    case "superscript":
      return shiftedText(text, SUPERSCRIPTS, "^");
    case "subscript":
      return shiftedText(text, SUBSCRIPTS, "_");
    default:
      return text;
  }
}

function richText(container: Element): string {
  const runs = elements(container, "r");
  return runs.length > 0
    ? runs.map(runText).join("")
    : (elements(container, "t")[0]?.textContent ?? "");
}

function customFormat(code: string): CellFormat {
  const withoutLiterals = code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
  if (/[dmyhs]/i.test(withoutLiterals)) return "date";
  return withoutLiterals.includes("%") ? "percent" : "plain";
}

function readCellFormats(styles: Document | null): CellFormat[] {
  if (!styles) return [];
  const custom = new Map(
    elements(styles, "numFmt").map((format) => [
      Number(format.getAttribute("numFmtId")),
      customFormat(format.getAttribute("formatCode") ?? ""),
    ]),
  );
  const cellStyles = elements(styles, "cellXfs")[0];
  if (!cellStyles) return [];

  return elements(cellStyles, "xf").map((style) => {
    const id = Number(style.getAttribute("numFmtId"));
    if (BUILT_IN_DATE_FORMATS.has(id)) return "date";
    if (BUILT_IN_PERCENT_FORMATS.has(id)) return "percent";
    return custom.get(id) ?? "plain";
  });
}

/** Excel stores 9.81 as 9.8100000000000005; rounding gives back what was typed. */
function tidyNumber(value: number): string {
  return String(Number(value.toPrecision(15)));
}

function numberCell(raw: string, format: CellFormat): CellValue {
  if (raw === "") return { text: "", isDate: false };
  if (format === "date") return { text: raw, isDate: true };
  return {
    text:
      format === "percent"
        ? `${tidyNumber(Number(raw) * 100)}%`
        : tidyNumber(Number(raw)),
    isDate: false,
  };
}

function cellValue(
  cell: Element,
  sharedStrings: string[],
  formats: CellFormat[],
): CellValue {
  const raw = elements(cell, "v")[0]?.textContent ?? "";
  switch (cell.getAttribute("t")) {
    case "s":
      return { text: sharedStrings[Number(raw)] ?? "", isDate: false };
    case "inlineStr":
      return { text: richText(cell), isDate: false };
    case "b":
      return { text: raw === "1" ? "True" : "False", isDate: false };
    case "d":
      return { text: raw, isDate: true };
    case "str":
    case "e":
      return { text: raw, isDate: false };
    default:
      return numberCell(
        raw,
        formats[Number(cell.getAttribute("s") ?? 0)] ?? "plain",
      );
  }
}

/** "C7" → 2. Null when the file leaves the reference out. */
function columnIndex(reference: string | null): number | null {
  const letters = reference?.match(/^[A-Z]+/)?.[0];
  if (!letters) return null;
  return (
    Array.from(letters).reduce(
      (total, letter) => total * 26 + letter.charCodeAt(0) - 64,
      0,
    ) - 1
  );
}

function readRow(
  row: Element,
  fallbackNumber: number,
  sharedStrings: string[],
  formats: CellFormat[],
): SheetRow {
  const cells: string[] = [];
  const dateColumns: number[] = [];

  elements(row, "c").forEach((cell, position) => {
    const column = columnIndex(cell.getAttribute("r")) ?? position;
    const { text, isDate } = cellValue(cell, sharedStrings, formats);
    cells[column] = text.trim();
    if (isDate) dateColumns.push(column);
  });

  return {
    number: Number(row.getAttribute("r")) || fallbackNumber,
    cells: Array.from(cells, (cell) => cell ?? ""),
    dateColumns,
  };
}

async function firstSheetName(readText: ZipTextReader): Promise<string | null> {
  const [workbook, relationships] = await Promise.all([
    readXml(readText, "xl/workbook.xml"),
    readXml(readText, "xl/_rels/workbook.xml.rels"),
  ]);
  if (!workbook || !relationships) return null;

  const sheetId = elements(workbook, "sheet")[0]?.getAttributeNS(
    RELATIONSHIPS_NAMESPACE,
    "id",
  );
  const target = elements(relationships, "Relationship")
    .find((relationship) => relationship.getAttribute("Id") === sheetId)
    ?.getAttribute("Target");
  if (!target) return null;
  return target.startsWith("/") ? target.slice(1) : `xl/${target}`;
}

/** The rows of the workbook's first sheet. */
export async function readXlsxRows(
  bytes: Uint8Array<ArrayBuffer>,
): Promise<SheetRow[]> {
  const readText = openZip(bytes);
  const sheetName = await firstSheetName(readText);
  const sheet = sheetName ? await readXml(readText, sheetName) : null;
  if (!sheet) {
    throw new UnreadableFileError(
      "This does not look like an Excel workbook. Upload an .xlsx or .csv file.",
    );
  }

  const [strings, styles] = await Promise.all([
    readXml(readText, "xl/sharedStrings.xml"),
    readXml(readText, "xl/styles.xml"),
  ]);
  const sharedStrings = strings ? elements(strings, "si").map(richText) : [];
  const formats = readCellFormats(styles);

  return elements(sheet, "row").map((row, index) =>
    readRow(row, index + 1, sharedStrings, formats),
  );
}
