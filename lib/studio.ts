import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { withImage } from "./expoTools";
import { palette, effect, reverseAlpha } from "./pixels";

export type Recipe = {
  mode: string;
  overlay?: string;
  amount: number;
  x: number;
  y: number;
  width: string;
  height: string;
};
export async function processPhoto(uri: string, out: File, r: Recipe) {
  const dimensions = r.mode === "Resize" || r.mode === "Crop";
  return withImage(
    uri,
    dimensions ? 2048 : r.mode === "Palette" ? 160 : 960,
    async (source) => {
      if (dimensions) {
        const w = Number(r.width),
          h = Number(r.height);
        if (![w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 2048))
          throw Error("Enter dimensions from 1 to 2048 px.");
        const ctx = ImageManipulator.manipulate(source);
        try {
          if (r.mode === "Resize") ctx.resize({ width: w, height: h });
          else {
            if (w > source.width || h > source.height)
              throw Error(
                "Crop must fit within " +
                  source.width +
                  " × " +
                  source.height +
                  ".",
              );
            ctx.crop({
              width: w,
              height: h,
              originX: Math.min(
                source.width - w,
                Math.max(0, Math.round(source.width * r.x - w / 2)),
              ),
              originY: Math.min(
                source.height - h,
                Math.max(0, Math.round(source.height * r.y - h / 2)),
              ),
            });
          }
          const result = await ctx.renderAsync();
          try {
            const saved = new File(
              (await result.saveAsync({ format: SaveFormat.PNG })).uri,
            );
            try {
              await saved.copy(out);
            } finally {
              saved.delete();
            }
          } finally {
            result.release();
          }
        } finally {
          ctx.release();
        }
        return [];
      }
      const png = (await import("@pdf-lib/upng")).default;
      const file = new File(
        (await source.saveAsync({ format: SaveFormat.PNG })).uri,
      );
      try {
        const raw = png.decode(await file.arrayBuffer());
        const bytes = new Uint8Array(png.toRGBA8(raw)[0]);
        if (r.mode === "Palette") return palette(bytes);
        if (r.mode === "GIF") {
          const { stillGif } = await import("./gif");
          await out.write(stillGif(bytes, raw.width, raw.height));
          return [];
        }
        if (r.mode === "Unblend") {
          if (!r.overlay)
            throw Error("Select the transparent overlay PNG first.");
          const mask = await withImage(r.overlay, 960, async (ref) => {
            if (ref.width !== raw.width || ref.height !== raw.height)
              throw Error("Overlay and photo must have the same dimensions.");
            const f = new File(
              (await ref.saveAsync({ format: SaveFormat.PNG })).uri,
            );
            try {
              return new Uint8Array(
                png.toRGBA8(png.decode(await f.arrayBuffer()))[0],
              );
            } finally {
              f.delete();
            }
          });
          await out.write(
            png.encode(
              [reverseAlpha(bytes, mask).buffer],
              raw.width,
              raw.height,
              0,
            ),
          );
          return [];
        }
        const adjusted = await effect(
          bytes,
          raw.width,
          raw.height,
          r.mode,
          r.amount,
          r.x,
          r.y,
        );
        await out.write(
          png.encode([adjusted.buffer], raw.width, raw.height, 0),
        );
        return [];
      } finally {
        file.delete();
      }
    },
  );
}
