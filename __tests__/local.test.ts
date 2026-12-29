import { safeName } from "../lib/filename";
import { GifReader } from "omggif";
import { stillGif } from "../lib/gif";
import JSZip from "jszip";
import {
  openArchive,
  limitedBytes,
  sheetText,
} from "../lib/documents";
import { effect, palette, reverseAlpha } from "../lib/pixels";
import { transform } from "../lib/pdf";
import { PDFDocument } from "pdf-lib";

test("unblend reverses a known translucent white overlay", () => {
  expect([
    ...reverseAlpha(
      Uint8Array.of(128, 128, 128, 255),
      Uint8Array.of(255, 255, 255, 128),
    ),
  ]).toEqual([0, 0, 0, 255]);
});
test("GIF exports a readable transparent frame", () => {
  const gif = new GifReader(
    stillGif(Uint8Array.of(255, 0, 0, 255, 0, 0, 0, 0), 2, 1),
  );
  const pixels = new Uint8Array(8);
  gif.decodeAndBlitFrameRGBA(0, pixels);
  expect(Array.from(pixels)).toEqual([255, 0, 0, 255, 0, 0, 0, 0]);
});
test("archive lists and extracts selected entries", async () => {
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    "<w:document><w:p><w:r><w:t>A &amp; B</w:t></w:r></w:p></w:document>",
  );
  const bytes = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
  });
  const doc = await openArchive(bytes, "docx");
  expect(await doc.page(0)).toBe("A & B");
  expect((await doc.extract(0)).length).toBeGreaterThan(10);
  await expect(limitedBytes(zip.file("word/document.xml")!, 5)).rejects.toThrow(
    "exceeds",
  );
});
test("archives cannot supply a folder path", () => {
  expect(safeName("../../docs/hello.pdf")).toBe("hello.pdf");
  expect(() => safeName("..")).toThrow();
});
test("spreadsheet resolves strings and preserves empty cells", () => {
  expect(
    sheetText(
      '<worksheet><sheetData><row><c t="s" r="A1"><v>0</v></c><c r="C1"><v>25</v></c></row></sheetData></worksheet>',
      ["Price"],
    ),
  ).toBe("Price   |      |   25");
});
test("cutout and grayscale preserve original bytes", async () => {
  const src = Uint8Array.from([255, 0, 0, 255, 0, 0, 255, 255]);
  const result = await effect(src, 2, 1, "Cutout", 0.5, 0, 0);
  expect(result[3]).toBe(0);
  expect(result[7]).toBe(255);
  expect(src[3]).toBe(255);
  expect(palette(result)).toEqual(["#0000FF"]);
  const gray = await effect(src, 2, 1, "Mono", 1, 0, 0);
  expect(gray[0]).toBe(gray[2]);
});
test("rotates only selected pages", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  pdf.addPage();
  const result = await PDFDocument.load(
    await transform("rotate", [{ bytes: () => pdf.save() }], "2"),
  );
  expect(result.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90]);
});
test("highlight adds content on every page", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  pdf.addPage();
  const out = await PDFDocument.load(
    await transform(
      "note",
      [{ bytes: () => pdf.save() }],
      "Local",
      "Highlight",
    ),
  );
  expect(out.getPages().every((p) => p.node.Contents())).toBe(true);
});
