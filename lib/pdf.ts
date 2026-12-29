import { PDFDocument, degrees, rgb } from "pdf-lib";

export function pages(input: string, total: number) {
  const result: number[] = [];
  for (const token of input.split(",")) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token.trim());
    if (!match) throw Error("Use page numbers or ranges like 3, 1-2.");
    const a = Number(match[1]),
      b = Number(match[2] ?? a);
    if (a < 1 || b < 1 || a > total || b > total)
      throw Error("Choose pages from 1 to " + total + ".");
    if (result.length + Math.abs(a - b) + 1 > 150)
      throw Error("Choose up to 150 pages.");
    for (let i = a; ; i += a > b ? -1 : 1) {
      result.push(i - 1);
      if (i === b) break;
    }
  }
  return result;
}

export async function transform(
  mode: string,
  inputs: { bytes(): Promise<Uint8Array> }[],
  value: string,
  annotation = "Header",
  angle = 90,
  opacity = 0.38,
) {
  const out = await PDFDocument.create();
  if (mode === "merge" && inputs.length < 2)
    throw Error("Choose at least two PDFs.");
  for (const file of inputs) {
    const input = await file.bytes();
    const src = await PDFDocument.load(input, {
      updateMetadata: false,
    });
    const indices =
      mode === "pages"
        ? pages(value, src.getPageCount())
        : src.getPageIndices();
    if (indices.length + out.getPageCount() > 150)
      throw Error("Limit the output to 150 pages.");
    if (
      mode === "note" ||
      mode === "optimize" ||
      mode === "stamp" ||
      mode === "rotate"
    ) {
      const selected =
        mode === "rotate" && value.trim()
          ? new Set(pages(value, src.getPageCount()))
          : undefined;
      for (const [index, page] of src.getPages().entries()) {
        if (mode === "rotate" && (!selected || selected.has(index)))
          page.setRotation(degrees((page.getRotation().angle + angle) % 360));
        if (mode === "note") {
          if (!value.trim()) throw Error("Enter a note.");
          const { width, height } = page.getSize();
          const x = width * 0.06,
            y = annotation === "Footer" ? height * 0.06 : height * 0.91;
          const size = Math.min(
            14,
            (width * 0.85) / value.trim().length,
            height * 0.045,
          );
          if (annotation === "Highlight" || annotation === "Note") {
            page.drawRectangle({
              x: x - 3,
              y: y - 4,
              width: width * 0.89,
              height: size + 8,
              color:
                annotation === "Note" ? rgb(0.85, 0.94, 1) : rgb(1, 0.91, 0.28),
              opacity: 0.8,
            });
          }
          page.drawText(value.trim(), { x, y, size });
        }
        if (mode === "stamp") {
          if (!value.trim()) throw Error("Enter watermark text.");
          const { width, height } = page.getSize();
          page.drawText(value.trim(), {
            x: width * 0.12,
            y: height * 0.35,
            size: Math.min(48, (width * 0.74) / value.trim().length),
            color: rgb(0.24, 0.26, 0.36),
            opacity,
            rotate: degrees(28),
          });
        }
      }
      const bytes = await src.save({ useObjectStreams: true });
      if (mode === "optimize" && bytes.length >= input.length)
        throw Error(
          "Repacking did not reduce this PDF. The original is unchanged.",
        );
      return bytes;
    }
    for (const p of await out.copyPages(src, indices)) out.addPage(p);
  }
  return out.save();
}
