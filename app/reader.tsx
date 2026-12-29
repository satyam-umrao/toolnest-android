import { showDialog } from "../lib/dialog";
import { useTheme, night } from "../components/Canvas";
import {
  EditorLinks,
  editorPad,
  FileStrip,
  Panel,
  Options,
  Round,
  Dock,
  ScaleBar,
} from "../components/EditorKit";
import {
  Comparison,
  TextPage,
  PageImage,
  Pending,
  usePreview,
} from "../components/Comparison";
import { PdfReader } from "../components/PdfReader";
import {
  ElasticScroll,
  renderElasticScroll,
} from "../components/ElasticScroll";
import { useCallback, useEffect, useState } from "react";
import {
  TextInput,
  ActivityIndicator,
  Text,
  View,
  FlatList,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Directory, File } from "expo-file-system";
import { Image } from "expo-image";
import * as Print from "expo-print";
import Storage from "expo-sqlite/kv-store";
import { Search, Button } from "../components/ui";
import { library, options, report } from "../lib/storage";
import { displayName, importLocal, opened, kind } from "../lib/metadata";
import { safeName } from "../lib/filename";
import {
  Picker,
  WorkspacePage,
  toolById,
  useWorkspaceStyles,
} from "../components/ToolWorkspace";
type Archive = Awaited<
  ReturnType<typeof import("../lib/documents").openArchive>
>;
export default function Reader() {
  const s = useWorkspaceStyles();
  const { id, name } = useLocalSearchParams<{ id?: string; name?: string }>();
  const [file, setFile] = useState<File>();
  const [archive, setArchive] = useState<Archive>();
  const [text, setText] = useState(""),
    [index, select] = useState(0),
    [busy, setBusy] = useState(false);
  const [query, set] = useState(""),
    [zoom, scale] = useState(1);
  const ext = file?.extension.toLowerCase().slice(1);
  const picture = file && kind(file.name) === "Images";
  const zip = ext === "zip";
  const tool = toolById(id, "reader");
  const { dark, preferences } = useTheme();
  const [mode, show] = useState("read"),
    [font, typeface] = useState("sans-serif"),
    [points, resize] = useState(14),
    [draft, revise] = useState<string>(),
    [paper, shade] = useState(
      preferences.reading === "auto"
        ? dark
          ? "night"
          : "plain"
        : preferences.reading,
    );
  const mark = "bookmark:" + file?.name;
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  async function load(source: File) {
    show("read");
    revise(undefined);
    setFile(source);
    opened(source.name);
    setArchive(undefined);
    setText("");
    set("");
    select(0);
    scale(1);
    const suffix = source.extension.toLowerCase().slice(1);
    if (kind(source.name) === "Images" || suffix === "pdf") return;
    if (["zip", "docx", "pptx", "xlsx", "epub"].includes(suffix)) {
      if (source.size > 12 * 1048576)
        throw Error("Archive previews support up to 12 MB.");
      const { openArchive } = await import("../lib/documents");
      const doc = await openArchive(await source.bytes(), suffix);
      setArchive(doc);
      const n = Math.min(
        doc.names.length - 1,
        Number(Storage.getItemSync("bookmark:" + source.name) || 0),
      );
      select(n);
      if (suffix !== "zip") setText(await doc.page(n));
    } else {
      if (
        ![
          "txt",
          "md",
          "markdown",
          "xml",
          "json",
          "csv",
          "log",
          "html",
          "yaml",
        ].includes(suffix)
      )
        throw Error("Preview unavailable for this format.");
      if (source.size > 1048576)
        throw Error("Text previews support up to 1 MB.");
      const body = await source.text();
      setText(
        suffix === "json" ? JSON.stringify(JSON.parse(body), null, 2) : body,
      );
    }
  }
  useEffect(() => {
    if (!name) return;
    const task = requestAnimationFrame(() => {
      const source =
        library.exists && library.list().find((f) => f.name === name);
      if (source instanceof File) {
        setBusy(true);
        load(source)
          .catch(report)
          .finally(() => setBusy(false));
      }
    });
    return () => cancelAnimationFrame(task);
  }, [name]);
  const makePdf = useCallback(
    async (all: boolean) => {
      let rows = [draft ?? text];
      if (all && archive) {
        if (archive.names.length > 50)
          throw Error("Export up to 50 parts or choose one.");
        rows = [];
        let length = 0;
        for (let i = 0; i < archive.names.length; i++) {
          const part =
            i === index && draft !== undefined ? draft : await archive.page(i);
          length += part.length;
          if (length > 300000)
            throw Error("Export one part at a time for larger documents.");
          rows.push(part);
        }
      }
      if (rows.join("").length > 300000)
        throw Error("Export supports up to 300,000 characters.");
      const html =
        "<html><head><meta charset='utf-8'><style>body{margin:36px}pre{font-family:" +
        font +
        ";font-size:" +
        points +
        "pt;line-height:1.45;}</style></head><body>" +
        rows
          .map(
            (v, i) =>
              "<pre style='white-space:pre-wrap;overflow-wrap:anywhere;page-break-before:" +
              (i ? "always" : "auto") +
              "'>" +
              v
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;") +
              "</pre>",
          )
          .join("") +
        "</body></html>";
      const result = await Print.printToFileAsync({ html });
      return new File(result.uri);
    },
    [text, archive, draft, index, font, points],
  );
  const preview = useCallback(
    async (dir: Directory) => {
      const temp = await makePdf(false);
      const target = new File(dir, "document.pdf");
      await temp.move(target);
      return target;
    },
    [makePdf],
  );
  const current = usePreview(
    text && mode === "pdf" && !zip ? preview : undefined,
    450,
  );
  async function exportPdf(all: boolean) {
    const out = new File(library, Date.now() + "-document.pdf");
    if (!all && current?.value) await current.value.copy(out);
    else await (await makePdf(all)).move(out);
    opened(out.name);
    showDialog("Saved on device", displayName(out.name));
  }
  function chooseFile() {
    run(async () => {
      const f = await importLocal();
      if (f) await load(f);
    });
  }
  if (file && ext === "pdf")
    return (
      <WorkspacePage tool={toolById("read", "read")} active>
        <PdfReader
          key={file.uri}
          file={file}
          change={chooseFile}
          deleted={() => router.replace("/")}
        />
      </WorkspacePage>
    );
  if (!file) return <Picker tool={tool} busy={busy} onPress={chooseFile} />;
  const rows = zip ? (archive?.names ?? []) : text ? text.split("\n") : [];
  const filtered = rows
    .map((line, i) => ({ line, i }))
    .filter(({ line }) => line.toLowerCase().includes(query.toLowerCase()));
  return (
    <WorkspacePage tool={tool} active={!!file}>
      <FlatList
        renderScrollComponent={renderElasticScroll}
        contentContainerStyle={{ ...editorPad, gap: 0 }}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        data={mode === "pdf" && !zip ? [] : filtered}
        keyExtractor={({ i }) => String(i)}
        ListHeaderComponent={
          <View style={{ gap: 13 }}>
            <FileStrip
              file={file}
              icon={tool.icon}
              group={tool.group}
              disabled={busy}
              change={chooseFile}
              more={() => options(file, () => router.replace("/"))}
            />
            {!!text && !zip && (
              <Options
                items={[
                  ["read", "Read", "book-outline"],
                  ["pdf", "Edit & export", "create-outline"],
                ]}
                value={mode}
                select={show}
                tint="#C8E99F"
              />
            )}
            {busy && <ActivityIndicator />}

            {picture && file && (
              <Panel>
                <EditorLinks file={file} />
                <ElasticScroll horizontal>
                  <Image
                    source={file.uri}
                    style={{
                      width: 290 * zoom,
                      height: 360 * zoom,
                      borderRadius: 16,
                    }}
                    contentFit="contain"
                    cachePolicy="memory"
                  />
                </ElasticScroll>
                <ScaleBar
                  label="Zoom"
                  min={50}
                  max={300}
                  step={25}
                  value={zoom * 100}
                  change={(n) => scale(n / 100)}
                />
              </Panel>
            )}
            {archive && !zip && archive.names.length > 1 && (
              <>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Options
                      scroll
                      items={archive.names.map((_, i) => [
                        String(i),
                        (ext === "pptx"
                          ? "Slide "
                          : ext === "xlsx"
                            ? "Sheet "
                            : "Part ") +
                          (i + 1),
                      ])}
                      value={String(index)}
                      select={(v) => {
                        if (Number(v) === index || busy) return;
                        const switchPart = () =>
                          run(async () => {
                            setText(await archive.page(Number(v)));
                            revise(undefined);
                            select(Number(v));
                            set("");
                          });
                        if (draft !== undefined)
                          showDialog(
                            "Discard this edit?",
                            "Save a PDF first to keep your changes.",
                            [
                              { text: "Cancel" },
                              {
                                text: "Discard",
                                style: "destructive",
                                onPress: switchPart,
                              },
                            ],
                          );
                        else switchPart();
                      }}
                    />
                  </View>
                  <Round
                    icon="bookmark-outline"
                    label="Bookmark part"
                    onPress={() => {
                      Storage.setItemSync(mark, String(index));
                      showDialog("Bookmark saved");
                    }}
                  />
                </View>
              </>
            )}
            {mode === "pdf" && (
              <>
                {!!text && (
                  <Comparison original={<TextPage text={text} />}>
                    {current?.value ? (
                      <PageImage key={current.value.uri} file={current.value} />
                    ) : (
                      <Pending error={current?.error} />
                    )}
                  </Comparison>
                )}

                <Panel
                  title="PDF layout"
                  icon="text-outline"
                  action={
                    <Round
                      tint="#F2EFE6"
                      icon="refresh-outline"
                      label="Reset document"
                      onPress={() => {
                        revise(undefined);
                        resize(14);
                        typeface("sans-serif");
                      }}
                    />
                  }
                >
                  <Options
                    items={[
                      ["sans-serif", "Sans"],
                      ["serif", "Serif"],
                      ["monospace", "Mono"],
                    ]}
                    value={font}
                    select={typeface}
                  />
                  <ScaleBar
                    label="Type size"
                    min={9}
                    max={26}
                    step={1}
                    suffix=" pt"
                    value={points}
                    change={resize}
                  />
                  {text.length <= 20000 ? (
                    <TextInput
                      multiline
                      textAlignVertical="top"
                      accessibilityLabel="Text for PDF"
                      value={draft ?? text}
                      onChangeText={revise}
                      style={{
                        backgroundColor: dark ? night.field : "#F6F3EB",
                        borderRadius: 16,
                        height: 140,
                        padding: 13,
                        color: dark ? night.text : "#181925",
                        fontSize: 16,
                        fontFamily: font,
                      }}
                    />
                  ) : (
                    <Text style={s.sub}>
                      Text editing is available for parts up to 20,000
                      characters.
                    </Text>
                  )}
                  <Text style={s.sub}>Edits apply to your PDF copy.</Text>
                  {archive && archive.names.length > 1 && (
                    <Button
                      disabled={busy}
                      onPress={() => run(() => exportPdf(true))}
                    >
                      <Text style={s.label}>
                        Save all {archive.names.length} parts as PDF
                      </Text>
                    </Button>
                  )}
                </Panel>
              </>
            )}
            {!!text && mode === "read" && (
              <Panel>
                <ScaleBar
                  label="Text size"
                  min={75}
                  max={225}
                  step={25}
                  value={zoom * 100}
                  change={(n) => scale(n / 100)}
                />
                <Options
                  items={[
                    ["plain", "Paper"],
                    ["warm", "Sepia"],
                    ["night", "Night"],
                  ]}
                  value={paper}
                  select={shade}
                />
              </Panel>
            )}
            {(!!text || zip) && mode === "read" && (
              <Search
                query={query}
                set={set}
                placeholder={zip ? "Find an entry to extract" : "Find text"}
              />
            )}
            {file && mode === "read" && <View style={{ height: 1 }} />}
          </View>
        }
        renderItem={({ item, index: lineIndex }) =>
          zip && archive ? (
            <Button
              style={[s.card, { marginBottom: 8 }]}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  const out = new File(
                    library,
                    Date.now() + "-" + safeName(item.line),
                  );
                  await out.write(await archive.extract(item.i));
                  opened(out.name);
                  showDialog("Extracted on device", displayName(out.name));
                })
              }
            >
              <Text style={[s.label, { flex: 1 }]}>↓ {item.line}</Text>
            </Button>
          ) : (
            <Text
              selectable
              style={{
                paddingHorizontal: 18,
                paddingVertical: 3,
                color:
                  paper === "night"
                    ? "#F5F3EE"
                    : paper === "warm"
                      ? "#493513"
                      : "#191A23",
                backgroundColor:
                  paper === "night"
                    ? "#20222E"
                    : paper === "warm"
                      ? "#F4E4C5"
                      : "white",
                fontSize: 17 * zoom,
                lineHeight: 26 * zoom,
                ...(lineIndex === filtered.length - 1
                  ? {
                      paddingBottom: 18,
                      borderBottomLeftRadius: 22,
                      borderBottomRightRadius: 22,
                    }
                  : {}),
                ...(lineIndex === 0
                  ? {
                      paddingTop: 18,
                      borderTopLeftRadius: 22,
                      borderTopRightRadius: 22,
                    }
                  : {}),
              }}
            >
              {item.line || " "}
            </Text>
          )
        }
      />
      {mode === "pdf" && !!text && (
        <Dock
          group={tool.group}
          label="Save PDF"
          icon="download-outline"
          disabled={busy || !current?.value}
          press={() => run(() => exportPdf(false))}
        />
      )}
    </WorkspacePage>
  );
}
