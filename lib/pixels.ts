// Recover source RGB from a known alpha overlay. Opaque pixels have no inverse.
export function reverseAlpha(image: Uint8Array, mask: Uint8Array) {
  if (image.length !== mask.length)
    throw Error("Overlay must match the image.");
  const output = new Uint8Array(image);
  for (let i = 0; i < image.length; i += 4) {
    const a = mask[i + 3] / 255;
    if (!a || a >= 1) continue;
    for (let k = 0; k < 3; k++)
      output[i + k] = Math.max(
        0,
        Math.min(255, Math.round((image[i + k] - a * mask[i + k]) / (1 - a))),
      );
  }
  return output;
}

export function palette(bytes: Uint8Array) {
  const bins = new Map<number, number[]>();
  for (let i = 0; i < bytes.length; i += 4) {
    if (bytes[i + 3] < 128) continue;
    const r = bytes[i],
      g = bytes[i + 1],
      b = bytes[i + 2];
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const v = bins.get(key) || [0, 0, 0, 0];
    v[0] += r;
    v[1] += g;
    v[2] += b;
    v[3]++;
    bins.set(key, v);
  }
  return [...bins.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, 6)
    .map(
      (v) =>
        "#" +
        v
          .slice(0, 3)
          .map((c) =>
            Math.round(c / v[3])
              .toString(16)
              .padStart(2, "0"),
          )
          .join("")
          .toUpperCase(),
    );
}

export async function effect(
  src: Uint8Array,
  w: number,
  h: number,
  mode: string,
  amount: number,
  x: number,
  y: number,
) {
  const dst = new Uint8Array(src);
  const cx = Math.min(w - 1, Math.max(0, Math.floor(x * w))),
    cy = Math.min(h - 1, Math.max(0, Math.floor(y * h)));
  const key = (cy * w + cx) * 4;
  const radius = Math.max(2, Math.round(Math.min(w, h) * amount * 0.14));
  for (let row = 0; row < h; row++) {
    if (row % 64 === 0)
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    for (let col = 0; col < w; col++) {
      const i = (row * w + col) * 4;
      const r = src[i],
        g = src[i + 1],
        b = src[i + 2];
      if (mode === "Cutout") {
        const d = Math.hypot(r - src[key], g - src[key + 1], b - src[key + 2]);
        dst[i + 3] = Math.round(
          src[i + 3] * Math.max(0, Math.min(1, (d - amount * 95) / 16)),
        );
        continue;
      }
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const dx = col - cx,
        dy = row - cy;
      if (mode === "Heal" && dx * dx + dy * dy > radius * radius) continue;
      for (let c = 0; c < 3; c++) {
        const v = src[i + c];
        let out = v;
        if (mode === "Brighten") out = v + amount * 64;
        if (mode === "Contrast") out = 128 + (v - 128) * (1 + amount);
        if (mode === "Saturate") out = l + (v - l) * (1 + amount);
        if (mode === "Mono") out = l;
        if (mode === "Warm")
          out = v + (c === 0 ? 36 : c === 2 ? -30 : 6) * amount;
        if (
          mode === "Sharpen" &&
          row > 0 &&
          row < h - 1 &&
          col > 0 &&
          col < w - 1
        )
          out =
            v +
            amount *
              (4 * v -
                src[i - 4 + c] -
                src[i + 4 + c] -
                src[i - w * 4 + c] -
                src[i + w * 4 + c]);
        if (mode === "Heal") {
          const left = (row * w + Math.max(0, cx - radius - 1)) * 4 + c,
            right = (row * w + Math.min(w - 1, cx + radius + 1)) * 4 + c;
          const top = (Math.max(0, cy - radius - 1) * w + col) * 4 + c,
            bottom = (Math.min(h - 1, cy + radius + 1) * w + col) * 4 + c;
          const fill =
            (src[left] * (1 - dx / radius) +
              src[right] * (1 + dx / radius) +
              src[top] * (1 - dy / radius) +
              src[bottom] * (1 + dy / radius)) /
            4;
          out =
            v + (fill - v) * Math.min(1, 5 * (1 - Math.hypot(dx, dy) / radius));
        }
        dst[i + c] = Math.round(Math.min(255, Math.max(0, out)));
      }
    }
  }
  return dst;
}
