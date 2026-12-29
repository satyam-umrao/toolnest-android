import { GifWriter } from "omggif";
// Use a fixed 3/3/2 palette for predictable memory on low-RAM devices.
export function stillGif(bytes: Uint8Array, width: number, height: number) {
  const palette = Array.from(
    { length: 256 },
    (_, i) =>
      (Math.round(((i >> 5) * 255) / 7) << 16) |
      (Math.round((((i >> 2) & 7) * 255) / 7) << 8) |
      ((i & 3) * 85),
  );
  const pixels = new Array<number>(width * height);
  let alpha = false;
  for (let i = 0; i < pixels.length; i++) {
    const k = i * 4;
    if (bytes[k + 3] < 128) {
      alpha = true;
      pixels[i] = 0;
      continue;
    }
    const index =
      (bytes[k] & 224) | ((bytes[k + 1] >> 3) & 28) | (bytes[k + 2] >> 6);
    pixels[i] = index;
  }
  if (alpha) {
    palette[1] = 0;
    for (let i = 0; i < pixels.length; i++)
      if (!pixels[i] && bytes[i * 4 + 3] >= 128) pixels[i] = 1;
  }
  const out = new Uint8Array(2048 + pixels.length * 3);
  const writer = new GifWriter(out, width, height, { palette });
  writer.addFrame(0, 0, width, height, pixels, alpha ? { transparent: 0 } : {});
  return out.slice(0, writer.end());
}
