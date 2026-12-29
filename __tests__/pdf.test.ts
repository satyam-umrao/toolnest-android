import { PDFDocument } from "pdf-lib";
import { pages, transform } from "../lib/pdf";

async function fixture(...widths: number[]) {
  const doc = await PDFDocument.create();
  widths.forEach((w) => doc.addPage([w, 600]));
  const data = await doc.save({ useObjectStreams: false });
  return { bytes: async () => data };
}

test("handles repeated pages and descending ranges", () => {
  expect(pages("3-1, 2", 3)).toEqual([2, 1, 0, 1]);
});
test.each(["", "1,", "0", "4", "1.5", "-2", "2-1-3"])("rejects %s", (input) => {
  expect(() => pages(input, 3)).toThrow();
});
test("rejects excessive output before expanding the range", () => {
  expect(() => pages("1-999999", 999999)).toThrow();
});
test("merged PDF preserves file and page order", async () => {
  const inputs = [await fixture(400, 300), await fixture(200)];
  const merged = await PDFDocument.load(await transform("merge", inputs, ""));
  expect(merged.getPages().map((p) => p.getWidth())).toEqual([400, 300, 200]);
});
test("extracts and reorders without editing source", async () => {
  const file = await fixture(200, 300, 400);
  const result = await PDFDocument.load(
    await transform("pages", [file], "3,1"),
  );
  expect(result.getPages().map((p) => p.getWidth())).toEqual([400, 200]);
  expect((await PDFDocument.load(await file.bytes())).getPageCount()).toBe(3);
});
test("rotates, stamps and optimizes real PDFs", async () => {
  const file = await fixture(300, 400);
  const rotated = await PDFDocument.load(await transform("rotate", [file], ""));
  expect(rotated.getPages().map((p) => p.getRotation().angle)).toEqual([
    90, 90,
  ]);
  const stamped = await PDFDocument.load(
    await transform("stamp", [file], "DRAFT"),
  );
  expect(stamped.getPages().every((p) => p.node.Contents())).toBe(true);
  expect((await transform("optimize", [file], "")).length).toBeLessThan(
    (await file.bytes()).length,
  );
});
