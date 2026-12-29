import Storage from "expo-sqlite/kv-store";
function stars(): string[] {
  return JSON.parse(Storage.getItemSync("favorites") || "[]");
}
export function opened(name: string) {
  const recent: string[] = JSON.parse(Storage.getItemSync("recent") || "[]");
  Storage.setItemSync(
    "recent",
    JSON.stringify([name, ...recent.filter((n) => n !== name)].slice(0, 40)),
  );
}

export function recentFiles(): string[] {
  return JSON.parse(Storage.getItemSync("recent") || "[]");
}
export function changeHistory(old: string, next?: string) {
  const replace = (list: string[]) =>
    list.flatMap((n) => (n === old ? (next ? [next] : []) : [n]));
  Storage.setItemSync("recent", JSON.stringify(replace(recentFiles())));
  Storage.setItemSync("favorites", JSON.stringify(replace(stars())));
  const key = "bookmark:" + old;
  const bookmark = Storage.getItemSync(key);
  if (next && bookmark) Storage.setItemSync("bookmark:" + next, bookmark);
  if (next !== old) Storage.removeItemSync(key);
}
