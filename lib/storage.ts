import { showDialog } from "./dialog";
import { safeName } from "./filename";
import { changeHistory, opened, recentFiles } from "./history";
import { requireOptionalNativeModule } from "expo";
import { Directory, File, Paths } from "expo-file-system";
import { getDocumentAsync } from "expo-document-picker";
import * as Sharing from "expo-sharing";

interface Native {
  importFile(uri: string, dest: string, limit: number): Promise<number>;
  createPdf(inputs: string[], dest: string, text: boolean): Promise<void>;
  render(uri: string, dest: string, page: number): Promise<number>;
  edit(
    uri: string,
    dest: string,
    op: string,
    edge: number,
    quality: number,
  ): Promise<void>;
  sample(uri: string, x: number, y: number): Promise<string>;
  download(uri: string, mime: string): Promise<void>;
}
const moduleRef = requireOptionalNativeModule<Native>("Toolkit");
const hasToolkit = !!moduleRef;
const expoTools: Native = {
  async importFile(uri, dest, limit) {
    const input = new File(uri);
    if (!input.size || input.size > limit)
      throw Error("Empty or oversized file.");
    await input.copy(new File(dest));
    return input.size;
  },
  async edit(...args) {
    return (await import("./expoTools")).edit(...args);
  },
  async sample(...args) {
    return (await import("./expoTools")).sample(...args);
  },
  async createPdf(...args) {
    return (await import("./expoTools")).createPdf(...args);
  },
  async download(...args) {
    return (await import("./expoTools")).download(...args);
  },
  async render() {
    throw Error("Page rendering requires the ToolNest native module.");
  },
};
export function native() {
  return moduleRef ?? expoTools;
}
export function report(error: unknown) {
  showDialog(
    "Could not finish",
    error instanceof Error ? error.message : "Try a different file.",
    undefined,
    "error",
  );
}
export const library = new Directory(Paths.document, "ToolNest");
export const cache = new Directory(Paths.cache, "ToolNest");
export function files() {
  const ranks = new Map(recentFiles().map((name, i) => [name, i]));
  return library.exists
    ? library
        .list()
        .filter((f): f is File => f instanceof File)
        .sort(
          (a, b) =>
            (ranks.get(a.name) ?? 50) - (ranks.get(b.name) ?? 50) ||
            b.name.localeCompare(a.name),
        )
    : [];
}
export function size(n: number) {
  return n < 1048576
    ? Math.ceil(n / 1024) + " KB"
    : (n / 1048576).toFixed(1) + " MB";
}
export function options(file: File, refresh: () => void) {
  showDialog(
    file.name,
    "Downloads and apps you share with manage their own copies.",
    [
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          showDialog("Delete private copy?", file.name, [
            { text: "Cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: () => {
                try {
                  const old = file.name;
                  file.delete();
                  changeHistory(old);
                  refresh();
                } catch (e) {
                  report(e);
                }
              },
            },
          ]),
      },
      {
        text: "Share",
        onPress: () => Sharing.shareAsync(file.uri).catch(report),
      },
      {
        text: hasToolkit ? "Downloads" : "Save to folder",
        onPress: async () => {
          try {
            await native().download(
              file.uri,
              file.type || "application/octet-stream",
            );
            showDialog(hasToolkit ? "Saved to Downloads" : "Saved to folder");
          } catch (e) {
            report(e);
          }
        },
      },
    ],
    "file",
  );
}
export type Input = { name: string; file: File };
export async function pick(id: string, dir: Directory) {
  const multi = ["merge", "photos", "studio"].includes(id);
  const type =
    id === "text"
      ? "text/*"
      : ["studio", "palette", "photos", "image", "format", "color"].includes(id)
        ? "image/*"
        : "application/pdf";
  const result = await getDocumentAsync({
    type,
    multiple: multi,
    copyToCacheDirectory: !hasToolkit,
  });
  if (result.canceled) return;
  try {
    const max = ["photos", "studio"].includes(id) ? 6 : multi ? 10 : 1;
    if (
      result.assets.length > max ||
      (id === "merge" && result.assets.length < 2)
    )
      throw Error(
        "Choose " +
          (multi ? "up to " + max : "one") +
          " files" +
          (id === "merge" ? " (at least two)." : "."),
      );
    dir.create({ idempotent: true, intermediates: true });
    const inputs: Input[] = [];
    const limit =
      id === "text"
        ? 128 * 1024
        : (type === "application/pdf" && id !== "read" ? 10 : 32) * 1048576;
    let remaining = limit;
    for (const asset of result.assets) {
      if ((asset.size ?? 0) > remaining)
        throw Error("Selection exceeds " + size(limit) + ".");
      const file = new File(
        dir,
        String(inputs.length) + (id === "read" ? ".pdf" : ""),
      );
      if (file.exists) file.delete();
      remaining -= await native().importFile(asset.uri, file.uri, remaining);
      inputs.push({ file, name: asset.name });
    }
    // Keep selected originals available after the working directory is cleared.
    library.create({ idempotent: true });
    for (const input of inputs) {
      const name = safeName(input.name);
      let stamp = Date.now();
      let dest = new File(library, stamp + "-" + name);
      while (dest.exists) dest = new File(library, ++stamp + "-" + name);
      await input.file.move(dest);
      input.file = dest;
      opened(dest.name);
    }
    return inputs;
  } finally {
    if (!hasToolkit)
      for (const asset of result.assets) {
        if (
          asset.uri.startsWith(Paths.cache.uri + "/") ||
          (Paths.cache.uri.endsWith("/") &&
            asset.uri.startsWith(Paths.cache.uri))
        ) {
          const copy = new File(asset.uri);
          if (copy.exists) copy.delete();
        }
      }
  }
}
export async function save(
  dir: Directory,
  id: string,
  ext: string,
  write: (out: File) => Promise<void>,
) {
  const temp = new File(dir, "result." + ext);
  if (temp.exists) temp.delete();
  await write(temp);
  if (!temp.size) throw Error("Output is empty.");
  library.create({ idempotent: true });
  const output = new File(library, Date.now() + "-" + id + "." + ext);
  await temp.move(output);
  opened(output.name);
  return output;
}
