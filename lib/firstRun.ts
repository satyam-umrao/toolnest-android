import Storage from "expo-sqlite/kv-store";
const key = "intro.completed";
export function finishIntro() {
  Storage.setItemSync(key, "1");
}
export function needsIntro() {
  if (Storage.getItemSync(key)) return false;
  // Returning installations predate the tour. Keep their normal startup path.
  if (
    ["appearance", "preferences", "recent"].some(
      (name) => Storage.getItemSync(name) !== null,
    )
  ) {
    finishIntro();
    return false;
  }
  return true;
}
