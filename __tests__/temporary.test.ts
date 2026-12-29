import { Directory } from "expo-file-system";
import {
  clearTemporary,
  retainTemporary,
  temporaryBytes,
} from "../lib/temporary";

jest.mock("expo-file-system", () => {
  const files = new Map<string, number>();
  class File {
    exists = true;
    constructor(
      public uri: string,
      public size: number,
    ) {}
    delete() {
      if (this.uri.endsWith("/busy")) throw Error("In use");
      files.delete(this.uri);
    }
  }
  class Directory {
    exists = true;
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join("/");
    }
    list() {
      return Array.from(files)
        .filter(([path]) => path.slice(0, path.lastIndexOf("/")) === this.uri)
        .map(([path, size]) => new File(path, size));
    }
  }
  return { Directory, File, Paths: { cache: "cache" }, files };
});
jest.mock("../lib/storage", () => ({
  cache: new (jest.requireMock("expo-file-system").Directory)(
    "cache",
    "ToolNest",
  ),
}));
jest.mock("expo-image", () => ({
  Image: {
    clearDiskCache: async () => true,
    clearMemoryCache: async () => true,
  },
}));
const files: Map<string, number> = jest.requireMock("expo-file-system").files;
beforeEach(() => files.clear());

test("cleanup skips active previews, saved files and unrelated caches", async () => {
  const preview = new Directory("cache", "ToolNest", "preview");
  const release = retainTemporary(preview);
  files.set(preview.uri, 20);
  files.set("files/ToolNest/report.pdf", 90);
  files.set("cache/other/app", 4);
  for (const name of [
    "DocumentPicker",
    "ImageManipulator",
    "Print",
    "ToolNest",
  ])
    files.set("cache/" + name + "/old", 10);
  expect(temporaryBytes()).toBe(40);
  expect(await clearTemporary()).toEqual({
    removed: 40,
    remaining: 0,
    failures: 0,
  });
  expect(files.size).toBe(3);
  release();
  expect(temporaryBytes()).toBe(20);
});

test("cleanup reports leftover bytes and continues after a failed delete", async () => {
  files.set("cache/ToolNest/busy", 12);
  files.set("cache/Print/old", 30);
  expect(await clearTemporary()).toEqual({
    removed: 30,
    remaining: 12,
    failures: 1,
  });
});
