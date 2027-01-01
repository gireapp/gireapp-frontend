import { UnreadableFileError } from "@/features/admin/sheet-row";

const END_OF_DIRECTORY_SIGNATURE = 0x06054b50;
const END_OF_DIRECTORY_SIZE = 22;
const DIRECTORY_ENTRY_SIGNATURE = 0x02014b50;
const DIRECTORY_ENTRY_SIZE = 46;
const LOCAL_HEADER_SIZE = 30;
const STORED = 0;
const DEFLATED = 8;

type ZipEntry = {
  method: number;
  compressedSize: number;
  headerOffset: number;
};

function damagedFile(): UnreadableFileError {
  return new UnreadableFileError(
    "This Excel file could not be opened. It may be damaged or password-protected.",
  );
}

function findEndOfDirectory(view: DataView): number {
  for (
    let offset = view.byteLength - END_OF_DIRECTORY_SIZE;
    offset >= 0;
    offset -= 1
  ) {
    if (view.getUint32(offset, true) === END_OF_DIRECTORY_SIGNATURE) {
      return offset;
    }
  }
  throw damagedFile();
}

function listEntries(
  bytes: Uint8Array<ArrayBuffer>,
  view: DataView,
): Map<string, ZipEntry> {
  const end = findEndOfDirectory(view);
  const entryCount = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const entries = new Map<string, ZipEntry>();

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(offset, true) !== DIRECTORY_ENTRY_SIGNATURE) {
      throw damagedFile();
    }
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const nameStart = offset + DIRECTORY_ENTRY_SIZE;
    const name = new TextDecoder().decode(
      bytes.subarray(nameStart, nameStart + nameLength),
    );
    entries.set(name, {
      method: view.getUint16(offset + 10, true),
      compressedSize: view.getUint32(offset + 20, true),
      headerOffset: view.getUint32(offset + 42, true),
    });
    offset = nameStart + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readEntry(
  bytes: Uint8Array<ArrayBuffer>,
  view: DataView,
  entry: ZipEntry,
): Promise<string> {
  const nameLength = view.getUint16(entry.headerOffset + 26, true);
  const extraLength = view.getUint16(entry.headerOffset + 28, true);
  const start =
    entry.headerOffset + LOCAL_HEADER_SIZE + nameLength + extraLength;
  const content = new Response(
    bytes.slice(start, start + entry.compressedSize),
  );

  if (entry.method === STORED) return content.text();
  if (entry.method !== DEFLATED || !content.body) throw damagedFile();
  return new Response(
    content.body.pipeThrough(new DecompressionStream("deflate-raw")),
  ).text();
}

/** Reads a text file from inside a zip, or null when the zip has no such file. */
export type ZipTextReader = (name: string) => Promise<string | null>;

export function openZip(bytes: Uint8Array<ArrayBuffer>): ZipTextReader {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const entries = listEntries(bytes, view);
    return async (name) => {
      const entry = entries.get(name);
      if (!entry) return null;
      try {
        return await readEntry(bytes, view, entry);
      } catch {
        throw damagedFile();
      }
    };
  } catch {
    throw damagedFile();
  }
}
