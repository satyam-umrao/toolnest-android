import { opened } from "./history";
export { opened } from "./history";
import { File, Paths } from "expo-file-system";
import { getDocumentAsync } from "expo-document-picker";
import { library } from "./storage";
import { safeName } from "./filename";
export function displayName(name: string) {
  return name.replace(/^\d{13}-/, "");
}
export function kind(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "PDF";
  if (["jpeg", "jpg", "png", "webp", "gif", "svg", "bmp"].includes(ext || ""))
    return "Images";
  if (["xlsx", "csv"].includes(ext || "")) return "Sheets";
  if (ext === "pptx") return "Slides";
  if (ext === "zip") return "ZIP";
  return "Docs";
}
export async function importLocal(source?: File) {
  let cleanup = false;
  let original = source?.name;
  if (!source) {
    const picked = await getDocumentAsync({ copyToCacheDirectory: true });
    if (picked.canceled) return;
    original = picked.assets[0].name;
    source = new File(picked.assets[0].uri);
    cleanup = source.uri.startsWith(Paths.cache.uri);
  }
  try {
    if (!source.size || source.size > 32 * 1024 * 1024)
      throw Error("Choose a nonempty file under 32 MB.");
    library.create({ idempotent: true });
    const out = new File(
      library,
      Date.now() + "-" + safeName(original || source.name),
    );
    await source.copy(out);
    opened(out.name);
    return out;
  } finally {
    if (cleanup && source.exists) source.delete();
  }
}
