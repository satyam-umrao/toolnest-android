export function safeName(name: string) {
  const leaf = name
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^\p{L}\p{N} _.-]/gu, "_")
    .trim()
    .slice(-100);
  if (!leaf || /^\.+$/.test(leaf)) throw Error("Invalid filename.");
  return leaf;
}
