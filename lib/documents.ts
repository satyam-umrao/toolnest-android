import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  removeNSPrefix: true,
  parseTagValue: false,
  processEntities: false,
});
function decode(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}
export function plain(xml: string) {
  return decode(
    xml
      .replace(/<\/?(?:w:|a:)?(?:p|br|tr|h[1-6]|div|li)\b[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/\n\s*\n/g, "\n")
      .trim(),
  );
}
export function limitedBytes(
  entry: JSZip.JSZipObject,
  limit = 2 * 1024 * 1024,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    let length = 0;
    const chunks: Uint8Array[] = [];
    type Stream = {
      pause(): void;
      resume(): void;
      on(event: "data", fn: (chunk: Uint8Array) => void): Stream;
      on(event: "end", fn: () => void): Stream;
      on(event: "error", fn: (err: Error) => void): Stream;
    };
    const stream = (
      entry as JSZip.JSZipObject & { internalStream(t: string): Stream }
    ).internalStream("uint8array");
    stream
      .on("data", (chunk) => {
        length += chunk.length;
        if (length > limit) {
          stream.pause();
          reject(Error("Entry exceeds the preview size limit."));
          return;
        }
        chunks.push(chunk);
      })
      .on("error", reject)
      .on("end", () => {
        const result = new Uint8Array(length);
        let i = 0;
        for (const chunk of chunks) {
          result.set(chunk, i);
          i += chunk.length;
        }
        resolve(result);
      })
      .resume();
  });
}
function arr<T>(value: T | T[] | undefined): T[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}
function rich(v: unknown): string {
  if (v == null) return "";
  if (typeof v !== "object") return String(v);
  const node = v as Record<string, unknown>;
  return rich(node.t ?? node["#text"]) || arr(node.r).map(rich).join("");
}
export function sheetText(xml: string, shared: string[]) {
  const rows = arr(parser.parse(xml).worksheet?.sheetData?.row);
  return rows
    .map((row) => {
      const values: string[] = [];
      for (const c of arr(row.c)) {
        const letters = String(c["@r"] || "").match(/^[A-Z]+/)?.[0];
        const index = letters
          ? Array.from(letters as string).reduce(
              (a, b) => a * 26 + b.charCodeAt(0) - 64,
              0,
            ) - 1
          : values.length;
        if (index > 512) throw Error("Sheet exceeds 513 columns.");
        values[index] =
          c["@t"] === "s"
            ? (shared[Number(c.v)] ?? "")
            : rich(c.is ?? c.v ?? c.f);
      }
      return values.join("   |   ");
    })
    .join("\n");
}
export async function openArchive(bytes: Uint8Array, ext: string) {
  const zip = await JSZip.loadAsync(bytes);
  const entries = Object.keys(zip.files).filter((k) => !zip.files[k].dir);
  if (entries.length > 1500) throw Error("Archive exceeds 1,500 entries.");
  async function read(path: string) {
    const entry = zip.file(path);
    if (!entry) throw Error("Missing document part.");
    return new TextDecoder().decode(await limitedBytes(entry));
  }
  const pattern: Record<string, RegExp> = {
    docx: /^word\/document\.xml$/,
    pptx: /^ppt\/slides\/slide\d+\.xml$/,
    xlsx: /^xl\/worksheets\/sheet\d+\.xml$/,
    epub: /\.x?html?$/i,
    zip: /./,
  };
  const names = entries
    .filter((n) => pattern[ext].test(n))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!names.length) throw Error("No readable entries.");
  let strings: string[] | undefined;
  return {
    names,
    async page(index: number) {
      const xml = await read(names[index]);
      if (ext !== "xlsx") return plain(xml);
      if (!strings) {
        strings = zip.file("xl/sharedStrings.xml")
          ? arr(parser.parse(await read("xl/sharedStrings.xml")).sst?.si).map(
              rich,
            )
          : [];
      }
      return sheetText(xml, strings);
    },
    extract: (index: number) =>
      limitedBytes(zip.files[names[index]], 8 * 1024 * 1024),
  };
}
