import { showDialog } from "../lib/dialog";
import { useOpenTool } from "../components/useOpenTool";
import { useTheme, night } from "../components/Canvas";
import { retainTemporary } from "../lib/temporary";
import {
  localSource,
  editorPad,
  FileStrip,
  Panel,
  Options,
  Round,
  Dock,
  ScaleBar,
  tones,
} from "../components/EditorKit";
import {
  Comparison,
  Pending,
  Picture,
  PageImage,
  TextPage,
  usePreview,
} from "../components/Comparison";
import { PdfReader } from "../components/PdfReader";
import { ElasticScroll } from "../components/ElasticScroll";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image as RNImage,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Directory, File } from "expo-file-system";
import * as Clipboard from "expo-clipboard";
import { Screen, Button, s, ink, Results, accent } from "../components/ui";
import {
  Picker,
  WorkspacePage,
  useWorkspaceStyles,
} from "../components/ToolWorkspace";
import { tools, type Tool } from "../lib/tools";
import { descriptions, harmonies } from "../lib/colors";
import {
  cache,
  native,
  options,
  pick,
  report,
  save,
  size,
  type Input,
} from "../lib/storage";

function Choices({
  list,
  value,
  set,
}: {
  list: string[][];
  value: string;
  set: (v: string) => void;
}) {
  return <Options items={list} value={value} select={set} tint="#FFE38A" />;
}
function back() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
export default function ToolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tool = tools.find((t) => t.id === id);
  return tool ? (
    <Workspace key={tool.id} tool={tool} />
  ) : (
    <Screen>
      <ElasticScroll contentContainerStyle={s.pad}>
        <Button onPress={back}>
          <Text style={s.label}>← Back</Text>
        </Button>
        <Results query="" group={0} />
      </ElasticScroll>
    </Screen>
  );
}

function Workspace({ tool }: { tool: Tool }) {
  const openTool = useOpenTool();
  const s = useWorkspaceStyles();
  const { id } = tool;
  const image = id === "image" || id === "format";
  const [dir] = useState(() => new Directory(cache, String(Date.now())));
  const { source } = useLocalSearchParams<{ source?: string }>();
  const [inputs, setInputs] = useState<Input[]>(() => {
    const input = localSource(source, id);
    return input ? [input] : [];
  });
  const [busy, setBusy] = useState(false);
  const [sourcePage, selectSource] = useState(0);
  const [value, setValue] = useState("");
  const [angle, setAngle] = useState(90),
    [strength, setStrength] = useState(38);
  const [annotation, setAnnotation] = useState("Header");
  const [op, setOp] = useState("none");
  const { preferences, dark } = useTheme();
  const [edge, setEdge] = useState(preferences.edge);
  const [quality, setQuality] = useState(preferences.quality);
  const [ext, setExt] = useState(preferences.format);
  const [ratio, setRatio] = useState(1);
  const photo = useRef<React.ComponentRef<typeof View>>(null);
  const [color, setColor] = useState("");
  const [output, setOutput] = useState<File>();
  const live = useRef(true),
    working = useRef(false);
  useEffect(() => {
    const release = retainTemporary(dir);
    live.current = true;
    return () => {
      release();
      live.current = false;
      if (!working.current && dir.exists) dir.delete();
    };
  }, [dir]);
  async function run(job: () => Promise<void>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      await job();
    } catch (e) {
      if (live.current) report(e);
    } finally {
      working.current = false;
      if (live.current) setBusy(false);
      else if (dir.exists) dir.delete();
    }
  }
  function choose() {
    run(async () => {
      const list = await pick(id, dir);
      if (!list) return;
      const first = list[0].file;
      if (id === "color" || image) {
        const { width, height } = await RNImage.getSize(first.uri);
        setRatio(width / height);
      }
      selectSource(0);
      setInputs(list);
    });
  }
  const generate = useCallback(
    async (folder: Directory) => {
      const file = new File(folder, "preview." + (image ? ext : "pdf"));
      const uris = inputs.map((i) => i.file.uri);
      async function write() {
        if (id === "format" && ext === "gif") {
          const { processPhoto } = await import("../lib/studio");
          await processPhoto(uris[0], file, {
            mode: "GIF",
            x: 0,
            y: 0,
            amount: 0,
            width: "",
            height: "",
          });
          return;
        }
        if (image)
          return (
            ext === "webp" ? await import("../lib/expoTools") : native()
          ).edit(uris[0], file.uri, op, Number(edge), Number(quality));

        if (id === "text" || id === "photos")
          return native().createPdf(uris, file.uri, id === "text");
        const { transform } = await import("../lib/pdf");
        await file.write(
          await transform(
            id,
            inputs.map((i) => i.file),
            value,
            annotation,
            angle,
            strength / 100,
          ),
        );
      }
      await write();
      if (!file.size) throw Error("Output is empty.");
      return file;
    },
    [
      inputs,
      id,
      image,
      ext,
      op,
      edge,
      quality,
      value,
      annotation,
      angle,
      strength,
    ],
  );
  const ready = usePreview(
    inputs.length && !output && id !== "read" && id !== "color"
      ? generate
      : undefined,
  );
  const readText = useCallback(() => inputs[0].file.text(), [inputs]);
  const raw = usePreview(
    inputs.length && id === "text" ? readText : undefined,
    100,
  );
  function processFiles() {
    const result = ready?.value;
    if (!result) return;
    run(async () => {
      dir.create({ intermediates: true, idempotent: true });
      const out = await save(dir, id, image ? ext : "pdf", async (file) => {
        await result.copy(file);
      });
      setOutput(out);
    });
  }
  function move(i: number) {
    const next = [...inputs];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    selectSource(0);
    setInputs(next);
  }
  function copy(code: string) {
    run(async () => {
      await Clipboard.setStringAsync(code);
      showDialog("Copied", code);
    });
  }
  const formats = [
    ["jpg", "JPEG"],
    ["png", "PNG"],
    ["webp", "WebP"],
    ...(id === "format" ? [["gif", "Still GIF"]] : []),
  ];
  if (id === "read" && inputs.length)
    return (
      <WorkspacePage tool={tool} active>
        <PdfReader
          key={inputs[0].file.uri}
          file={inputs[0].file}
          change={() => setInputs([])}
          deleted={() => setInputs([])}
        />
      </WorkspacePage>
    );
  if (!inputs.length && !output) {
    const hints: Record<string, string> = {
      jpg: "Smaller files",
      png: "Lossless",
      webp: "Web optimized",
      gif: "First frame",
    };
    return (
      <Picker
        tool={tool}
        busy={busy}
        onPress={choose}
        format={
          id === "format" ? formats.find(([v]) => v === ext)?.[1] : undefined
        }
        choices={
          id === "format"
            ? formats.map(([value, label]) => ({
                value,
                label,
                hint: hints[value],
              }))
            : undefined
        }
        selected={ext}
        onSelect={setExt}
      />
    );
  }
  const formatPicker = <Choices value={ext} set={setExt} list={formats} />;
  return (
    <WorkspacePage tool={tool} active={!!inputs.length || !!output}>
      <ElasticScroll
        key={output ? "result" : inputs.length ? "editing" : "picker"}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={inputs.length && !output ? editorPad : s.pad}
      >
        {output ? (
          <>
            <View
              style={{ alignItems: "center", gap: 10, paddingVertical: 20 }}
            >
              <View
                style={[
                  s.icon,
                  {
                    backgroundColor: "#D5EDB9",
                    height: 68,
                    width: 68,
                    borderRadius: 34,
                  },
                ]}
              >
                <Ionicons name="checkmark" size={34} color="#275338" />
              </View>
              <Text style={s.title}>Saved on device</Text>
              <Text style={s.sub}>
                {output.name.replace(/^\d{13}-/, "")} · {size(output.size)}
              </Text>
            </View>
            {output.extension === ".pdf" && (
              <Button
                style={s.card}
                onPress={() =>
                  openTool({
                    pathname: "/reader",
                    params: { name: output.name },
                  })
                }
              >
                <Text style={s.label}>View or print PDF</Text>
              </Button>
            )}
            {(image || id === "read") && (
              <Image
                source={output.uri}
                contentFit="contain"
                cachePolicy="none"
                style={{ height: 240 }}
              />
            )}

            <Button
              style={s.action}
              onPress={() => options(output, () => setOutput(undefined))}
            >
              <Text style={s.white}>Download, share or delete</Text>
            </Button>
            <Button onPress={() => setOutput(undefined)}>
              <Text style={[s.label, { textAlign: "center" }]}>
                Back to tool
              </Text>
            </Button>
          </>
        ) : (
          <>
            <FileStrip
              file={inputs[sourcePage].file}
              icon={tool.icon}
              group={tool.group}
              disabled={busy}
              detail={
                inputs.length > 1
                  ? "File " + (sourcePage + 1) + " of " + inputs.length
                  : undefined
              }
              change={() => {
                selectSource(0);
                setInputs([]);
                setColor("");
              }}
            />
            {id !== "color" ? (
              <>
                <Comparison
                  original={
                    image || id === "photos" ? (
                      <Picture
                        file={inputs[sourcePage]?.file ?? inputs[0].file}
                      />
                    ) : id === "text" ? (
                      raw?.value !== undefined ? (
                        <TextPage text={raw.value} />
                      ) : (
                        <Pending error={raw?.error} />
                      )
                    ) : (
                      <PageImage
                        key={inputs[sourcePage].file.uri}
                        file={inputs[sourcePage].file}
                      />
                    )
                  }
                >
                  {ready?.value ? (
                    image ? (
                      <Picture file={ready.value} />
                    ) : (
                      <PageImage
                        key={ready.value.uri}
                        file={ready.value}
                        selectedPage={id === "photos" ? sourcePage : undefined}
                        onPage={id === "photos" ? selectSource : undefined}
                      />
                    )
                  ) : (
                    <Pending error={ready?.error} />
                  )}
                </Comparison>
                {ready?.value && (
                  <Text style={s.sub}>
                    {image ? ext.toUpperCase() : "PDF"} ·{" "}
                    {size(ready.value.size)} · Tap a preview to enlarge
                  </Text>
                )}
              </>
            ) : (
              <Comparison
                original={
                  <View
                    style={{
                      flex: 1,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Pressable
                      ref={photo}
                      disabled={busy}
                      style={{
                        width: "100%",
                        maxWidth: 203 * ratio,
                        aspectRatio: ratio,
                      }}
                      onPress={(e) => {
                        const { locationX, locationY } = e.nativeEvent;
                        photo.current?.measure((_, __, w, h) =>
                          run(async () =>
                            setColor(
                              await native().sample(
                                inputs[0].file.uri,
                                locationX / w,
                                locationY / h,
                              ),
                            ),
                          ),
                        );
                      }}
                    >
                      <Image
                        source={inputs[0].file.uri}
                        cachePolicy="none"
                        contentFit="fill"
                        style={{ flex: 1 }}
                      />
                    </Pressable>
                  </View>
                }
              >
                {color ? (
                  <View style={{ flex: 1, backgroundColor: color }} />
                ) : (
                  <Pending error="Tap a pixel on the original" />
                )}
              </Comparison>
            )}
            {id === "color" && (
              <>
                <Text style={s.sub}>
                  Tap the photo to sample a pixel. Tap a value to copy.
                </Text>
                {!!color && (
                  <>
                    <View style={s.card}>
                      <View style={[s.icon, { backgroundColor: color }]} />
                      <View style={{ flex: 1 }}>
                        {[
                          ...descriptions(color),
                          "--accent: " + color + ";",
                          "bg-[" + color + "]",
                          "color: '" + color + "'",
                        ].map((code) => (
                          <Button key={code} onPress={() => copy(code)}>
                            <Text style={s.label}>{code}</Text>
                          </Button>
                        ))}
                      </View>
                    </View>
                    <Text style={s.label}>
                      Complementary, analogous & triadic
                    </Text>
                    <View style={s.row}>
                      {harmonies(color).map((code) => (
                        <Button
                          key={code}
                          label={"Copy " + code}
                          onPress={() => copy(code)}
                          style={{
                            flex: 1,
                            backgroundColor: code,
                            borderRadius: 16,
                          }}
                        >
                          <View />
                        </Button>
                      ))}
                    </View>
                  </>
                )}
              </>
            )}

            {inputs.length > 1 && (
              <Panel
                title={id === "merge" ? "File order" : "Page order"}
                icon="layers-outline"
              >
                {inputs.map(({ file, name }, i) => (
                  <View
                    key={file.uri}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Pressable
                      onPress={() => selectSource(i)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      {id === "photos" ? (
                        <Image
                          source={file.uri}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                          }}
                        />
                      ) : (
                        <View
                          style={{
                            borderRadius: 19,
                            width: 38,
                            height: 38,
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: tones[tool.group],
                          }}
                        >
                          <Text style={{ color: ink, fontWeight: "700" }}>
                            {i + 1}
                          </Text>
                        </View>
                      )}
                      <Text numberOfLines={1} style={[s.label, { flex: 1 }]}>
                        {name}
                      </Text>
                    </Pressable>
                    <Round
                      icon="chevron-up"
                      label={"Move " + name + " up"}
                      disabled={i === 0 || busy}
                      tint="#F1EFE7"
                      onPress={() => move(i)}
                    />
                    <Round
                      icon="chevron-down"
                      label={"Move " + name + " down"}
                      disabled={i === inputs.length - 1 || busy}
                      tint="#F1EFE7"
                      onPress={() => move(i + 1)}
                    />
                  </View>
                ))}
              </Panel>
            )}
            {["rotate", "stamp", "note", "pages"].includes(id) && (
              <Panel
                icon="options-outline"
                title={
                  id === "rotate"
                    ? "Rotation"
                    : id === "pages"
                      ? "Page range"
                      : id === "stamp"
                        ? "Watermark"
                        : "Annotation"
                }
              >
                {id === "rotate" && (
                  <Options
                    items={[
                      ["90", "90°", "arrow-redo-outline"],
                      ["180", "180°"],
                      ["270", "270°", "arrow-undo-outline"],
                    ]}
                    value={String(angle)}
                    select={(v) => setAngle(Number(v))}
                  />
                )}
                {id === "stamp" && (
                  <ScaleBar
                    label="Opacity"
                    value={strength}
                    change={setStrength}
                  />
                )}
                {id === "note" && (
                  <Choices
                    value={annotation}
                    set={setAnnotation}
                    list={["Header", "Footer", "Highlight", "Note"].map((v) => [
                      v,
                      v,
                    ])}
                  />
                )}
                {(id === "rotate" ||
                  id === "pages" ||
                  id === "stamp" ||
                  id === "note") && (
                  <>
                    <Text style={s.label}>
                      {id === "rotate"
                        ? "Pages to rotate (leave empty for all)"
                        : id === "pages"
                          ? "Pages in output order, e.g. 3, 1-2"
                          : id === "note"
                            ? "Text on every page (Latin characters)"
                            : "Watermark text (Latin characters)"}
                    </Text>
                    <TextInput
                      value={value}
                      onChangeText={setValue}
                      maxLength={id !== "pages" && id !== "rotate" ? 48 : 600}
                      placeholder={
                        id === "rotate"
                          ? "All pages"
                          : id === "pages"
                            ? "1-3, 5"
                            : "DRAFT"
                      }
                      placeholderTextColor="#797988"
                      style={{
                        backgroundColor: dark ? night.field : "white",
                        color: dark ? night.text : ink,
                        padding: 16,
                        fontSize: 17,
                        borderRadius: 14,
                      }}
                    />
                  </>
                )}
              </Panel>
            )}
            {image && (
              <Panel title="Image settings" icon="options-outline">
                {id === "image" && (
                  <>
                    <Text style={s.label}>Transform</Text>
                    <Choices
                      value={op}
                      set={setOp}
                      list={[
                        ["none", "Original"],
                        ["right", "90° right"],
                        ["left", "90° left"],
                        ["flip", "Mirror"],
                        ["vertical", "Flip"],
                        ["square", "1:1"],
                        ["classic", "4:3"],
                        ["wide", "16:9"],
                      ]}
                    />
                  </>
                )}
                {image && (
                  <>
                    {ext !== "gif" && (
                      <>
                        <Text style={s.label}>Longest edge before crop</Text>
                        <Choices
                          value={edge}
                          set={setEdge}
                          list={["640", "1024", "1600", "2048"].map((v) => [
                            v,
                            v + " px",
                          ])}
                        />
                      </>
                    )}
                    <Text style={s.label}>Output format</Text>
                    {formatPicker}
                    {ext === "gif" ? (
                      <Text style={s.sub}>First frame only · up to 960 px</Text>
                    ) : (
                      ext !== "png" && (
                        <>
                          <Text style={s.label}>Output quality</Text>
                          <ScaleBar
                            label="Quality"
                            min={10}
                            value={Number(quality)}
                            change={(n) => setQuality(String(n))}
                          />
                        </>
                      )
                    )}
                  </>
                )}
              </Panel>
            )}
          </>
        )}
        {busy && !!inputs.length && (
          <ActivityIndicator color={accent} size="large" />
        )}
      </ElasticScroll>
      {!!inputs.length && !output && id !== "color" && (
        <Dock
          group={tool.group}
          label={image ? "Save " + ext.toUpperCase() : "Save PDF"}
          icon="download-outline"
          press={processFiles}
          disabled={busy || !ready?.value}
          secondary={
            image || ["rotate", "stamp", "note", "pages"].includes(id) ? (
              <Round
                icon="refresh-outline"
                label="Reset adjustments"
                disabled={busy}
                onPress={() => {
                  setValue("");
                  setAnnotation("Header");
                  setStrength(38);
                  setAngle(90);
                  setQuality(preferences.quality);
                  setOp("none");
                  setEdge(preferences.edge);
                  setExt(preferences.format);
                }}
              />
            ) : undefined
          }
        />
      )}
    </WorkspacePage>
  );
}
