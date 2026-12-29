import { Directory, File, Paths } from "expo-file-system";
import { Image } from "expo-image";
import { cache } from "./storage";

// A screen can stay mounted behind Settings. Its preview may still be needed for saving.
const active = new Set<string>();
export function retainTemporary(dir: Directory) {
  const key = dir.uri;
  active.add(key);
  return () => {
    active.delete(key);
  };
}
function disposable() {
  const entries = cache.exists
    ? cache.list().filter((entry) => !active.has(entry.uri))
    : [];
  const folders = ["DocumentPicker", "ImageManipulator", "Print"].map(
    (name) => new Directory(Paths.cache, name),
  );
  for (const folder of folders)
    if (folder.exists) entries.push(...folder.list());
  return entries;
}
function measure(entry: Directory | File): number {
  if (entry instanceof File) return entry.size || 0;
  return entry.list().reduce((sum, f) => sum + measure(f), 0);
}
export function temporaryBytes() {
  const images = new Directory(Paths.cache, "image_manager_disk_cache");
  return (
    disposable().reduce((sum, item) => sum + measure(item), 0) +
    (images.exists ? measure(images) : 0)
  );
}
export async function clearTemporary() {
  let failures = 0;
  const before = temporaryBytes();
  for (const entry of disposable()) {
    try {
      if (entry.exists) entry.delete();
    } catch {
      failures++;
    }
  }
  for (const clear of [
    () => Image.clearDiskCache(),
    () => Image.clearMemoryCache(),
  ]) {
    try {
      if (!(await clear())) failures++;
    } catch {
      failures++;
    }
  }
  const remaining = temporaryBytes();
  return { removed: Math.max(0, before - remaining), remaining, failures };
}
