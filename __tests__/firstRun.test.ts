import { needsIntro, finishIntro } from "../lib/firstRun";
import Storage from "expo-sqlite/kv-store";
jest.mock("expo-sqlite/kv-store", () => {
  const data = new Map();
  return {
    getItemSync: (key: string) => data.get(key) ?? null,
    setItemSync: (key: string, value: string) => data.set(key, value),
    clearSync: () => data.clear(),
  };
});
beforeEach(() => {
  Storage.clearSync();
});
test("first launch keeps the tour until completion or skip", () => {
  expect(needsIntro()).toBe(true);
  expect(needsIntro()).toBe(true);
  finishIntro();
  expect(needsIntro()).toBe(false);
});
test.each(["preferences", "appearance", "recent"])(
  "existing installation with %s skips the tour",
  (key) => {
    Storage.setItemSync(key, "existing");
    expect(needsIntro()).toBe(false);
    expect(Storage.getItemSync(key)).toBe("existing");
  },
);
