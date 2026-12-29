export function descriptions(hex: string) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const values = channels.map((x) => x / 255);
  const [r, g, b] = values;
  const max = Math.max(...values),
    min = Math.min(...values);
  const delta = max - min;
  const l = (min + max) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;
  const sector = !delta
    ? 0
    : max === r
      ? (g - b) / delta
      : max === g
        ? 2 + (b - r) / delta
        : 4 + (r - g) / delta;
  const h = Math.round(sector * 60 + 360) % 360;
  const cmyk = [...values.map((x) => (max ? 1 - x / max : 0)), 1 - max];
  const percent = (v: number) => Math.round(v * 100) + "%";
  return [
    hex,
    "rgb(" + channels.join(", ") + ")",
    "hsl(" + [h, percent(s), percent(l)].join(", ") + ")",
    "CMYK " + cmyk.map(percent).join(" "),
  ];
}

export function harmonies(hex: string) {
  const hsl = descriptions(hex)[2];
  return [180, 30, -30, 120, -120].map((offset) =>
    hsl.replace(/\d+/, (h) => String((Number(h) + offset + 360) % 360)),
  );
}
