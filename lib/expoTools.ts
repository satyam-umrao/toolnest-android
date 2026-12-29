import { File, Directory } from "expo-file-system";
import {
  ImageManipulator,
  SaveFormat,
  FlipType,
  type ImageRef,
} from "expo-image-manipulator";

// Expo Go has no access to the standalone app's local Kotlin module.
export async function withImage<T>(
  uri: string,
  edge: number,
  work: (source: ImageRef) => Promise<T>,
) {
  const ctx = ImageManipulator.manipulate(uri, {
    maxWidth: edge,
    maxHeight: edge,
  });
  try {
    const source = await ctx.renderAsync();
    try {
      return await work(source);
    } finally {
      source.release();
    }
  } finally {
    ctx.release();
  }
}

export async function edit(
  uri: string,
  dest: string,
  op: string,
  edge: number,
  quality: number,
) {
  await withImage(uri, edge, async (source) => {
    const ctx = ImageManipulator.manipulate(source);
    try {
      if (op === "left" || op === "right") ctx.rotate(op === "left" ? -90 : 90);
      if (op === "flip" || op === "vertical")
        ctx.flip(op === "flip" ? FlipType.Horizontal : FlipType.Vertical);
      const aspect =
        op === "wide"
          ? 16 / 9
          : op === "classic"
            ? 4 / 3
            : op === "square"
              ? 1
              : 0;
      if (aspect) {
        const width = Math.max(
          1,
          Math.min(source.width, Math.floor(source.height * aspect)),
        );
        const height = Math.max(
          1,
          Math.min(source.height, Math.floor(source.width / aspect)),
        );
        ctx.crop({
          width,
          height,
          originX: Math.floor((source.width - width) / 2),
          originY: Math.floor((source.height - height) / 2),
        });
      }
      const result = await ctx.renderAsync();
      try {
        const saved = await result.saveAsync({
          format: dest.endsWith(".png")
            ? SaveFormat.PNG
            : dest.endsWith(".webp")
              ? SaveFormat.WEBP
              : SaveFormat.JPEG,
          compress: quality / 100,
        });
        const file = new File(saved.uri);
        try {
          await file.copy(new File(dest));
        } finally {
          file.delete();
        }
      } finally {
        result.release();
      }
    } finally {
      ctx.release();
    }
  });
}

export async function sample(uri: string, x: number, y: number) {
  return withImage(uri, 1024, async (source) => {
    const ctx = ImageManipulator.manipulate(source);
    try {
      const position = (v: number, n: number) =>
        Math.max(0, Math.min(n - 1, Math.floor(v * n)));
      ctx.crop({
        originX: position(x, source.width),
        originY: position(y, source.height),
        width: 1,
        height: 1,
      });
      const pixel = await ctx.renderAsync();
      try {
        const file = new File(
          (await pixel.saveAsync({ format: SaveFormat.PNG })).uri,
        );
        try {
          const png = (await import("@pdf-lib/upng")).default;
          const rgba = new Uint8Array(
            png.toRGBA8(png.decode(await file.arrayBuffer()))[0],
          );
          return (
            "#" +
            Array.from(rgba.slice(0, 3), (n) => n.toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase()
          );
        } finally {
          file.delete();
        }
      } finally {
        pixel.release();
      }
    } finally {
      ctx.release();
    }
  });
}

export async function createPdf(uris: string[], dest: string, text: boolean) {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  if (text) {
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const body = await new File(uris[0]).text();
    if (!body.trim()) throw Error("No text found.");
    let page = pdf.addPage([595, 842]),
      y = 790;
    for (const line of body
      .replace(/\r\n?/g, "\n")
      .replace(/\t/g, "    ")
      .split("\n")) {
      for (let i = 0; i < Math.max(1, line.length); i += 48) {
        if (y < 42) {
          if (pdf.getPageCount() >= 100) throw Error("Text exceeds 100 pages.");
          page = pdf.addPage([595, 842]);
          y = 790;
        }
        page.drawText(line.slice(i, i + 48), { font, x: 40, y, size: 11 });
        y -= 15;
      }
    }
  } else {
    for (const uri of uris) {
      await withImage(uri, 1280, async (source) => {
        const image = new File(
          (await source.saveAsync({ format: SaveFormat.JPEG, compress: 0.86 }))
            .uri,
        );
        try {
          const photo = await pdf.embedJpg(await image.bytes());
          const { width, height } = photo.scaleToFit(555, 802);
          pdf.addPage([595, 842]).drawImage(photo, {
            width,
            height,
            x: (595 - width) / 2,
            y: (842 - height) / 2,
          });
        } finally {
          image.delete();
        }
      });
    }
  }
  await new File(dest).write(await pdf.save());
}

export async function download(uri: string, mime: string) {
  const source = new File(uri);
  const folder = await Directory.pickDirectoryAsync();
  const target = folder.createFile(source.name, mime);
  await target.write(await source.bytes());
}
