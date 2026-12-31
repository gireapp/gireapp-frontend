import { UnreadableFileError, type SheetRow } from "@/features/admin/sheet-row";

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Excel's plain "CSV" option uses an older encoding that turns symbols
    // like Ω into "?", so guessing at it could add wrong questions.
    throw new UnreadableFileError(
      'This CSV file could not be read. Save it as an Excel workbook (.xlsx) or as "CSV UTF-8" and upload it again.',
    );
  }
}

function splitRecords(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let inQuotes = false;

  const endCell = () => {
    record.push(cell);
    cell = "";
  };
  const endRecord = () => {
    endCell();
    records.push(record);
    record = [];
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);

    if (inQuotes) {
      if (character !== '"') {
        cell += character;
      } else if (text.charAt(index + 1) === '"') {
        cell += '"';
        index += 1;
      } else {
        inQuotes = false;
      }
    } else if (character === '"' && cell === "") {
      inQuotes = true;
    } else if (character === ",") {
      endCell();
    } else if (character === "\n") {
      endRecord();
    } else {
      cell += character;
    }
  }

  if (cell !== "" || record.length > 0) endRecord();
  return records;
}

export function readCsvRows(bytes: Uint8Array): SheetRow[] {
  const text = decodeUtf8(bytes).replace(/\r\n?/g, "\n");
  return splitRecords(text).map((cells, index) => ({
    number: index + 1,
    cells: cells.map((cell) => cell.trim()),
    dateColumns: [],
  }));
}
