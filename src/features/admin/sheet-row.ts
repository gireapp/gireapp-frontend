export type SheetRow = {
  /** The row number the author sees in their spreadsheet, for error messages. */
  number: number;
  cells: string[];
  /** Columns Excel converted to a date, such as a typed "1/2". */
  dateColumns: number[];
};

/** The file cannot be read at all. The message is shown to the author as is. */
export class UnreadableFileError extends Error {}
