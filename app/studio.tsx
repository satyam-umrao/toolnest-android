import { showDialog } from "../lib/dialog";
import { Ionicons } from "@expo/vector-icons";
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
  Picture,
  Pending,
  usePreview,
} from "../components/Comparison";
import { ElasticScroll } from "../components/ElasticScroll";
import { useCallback, useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Image as RNImage,
} from "react-native";
import { Image } from "expo-image";
import { File, Directory } from "expo-file-system";
import { useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Button } from "../components/ui";
import {
  Picker,
  WorkspacePage,
  useWorkspaceStyles,
  toolById,
} from "../components/ToolWorkspace";
import { pick, cache, report, library, type Input } from "../lib/storage";
import { opened } from "../lib/history";
import { processPhoto, type Recipe } from "../lib/studio";
const effectIcons = [
  "sunny-outline",
  "contrast-outline",
  "color-fill-outline",
  "aperture-outline",
  "flame-outline",
  "moon-outline",
  "cut-outline",
  "bandage-outline",
  "layers-outline",
  "crop-outline",
  "resize-outline",
  "color-palette-outline",
] as const;
const effects = [
  "Brighten",
  "Contrast",
  "Saturate",
  "Sharpen",
  "Warm",
  "Mono",
  "Cutout",
  "Heal",
  "Unblend",
  "Crop",
  "Resize",
  "Palette",
];

export default function Studio() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useWorkspaceStyles();
  const [dir] = useState(() => new Directory(cache, "photos" + Date.now()));
  const { source } = useLocalSearchParams<{ source?: string }>();
  const [ratio, aspect] = useState(1);
  const [initial] = useState(() => localSource(source, id));
  const [inputs, choose] = useState<Input[]>(initial ? [initial] : []);
  useEffect(() => {
    if (!initial) return;
    let valid = true;
    RNImage.getSize(initial.file.uri)
      .then(({ width, height }) => {
        if (valid) aspect(width / height);
      })
      .catch(report);
    return () => {
      valid = false;
    };
  }, [initial]);
  const [recipe, set] = useState<Recipe>({
    mode:
      id === "palette" ? "Palette" : id === "unblend" ? "Unblend" : "Brighten",
    amount: 0.5,
    x: 0.5,
    y: 0.5,
    width: "512",
    height: "512",
  });
  const [busy, status] = useState("");
  const active = useRef(true),
    lock = useRef(false);
  const bounds = useRef({ width: 1, height: 1 });
  useEffect(() => {
    const release = retainTemporary(dir);
    active.current = true;
    return () => {
      release();
      active.current = false;
      if (!lock.current && dir.exists) dir.delete();
    };
  }, [dir]);
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    status("Processing…");
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      lock.current = false;
      status("");
      if (!active.current && dir.exists) dir.delete();
    }
  }
  const [undo, remember] = useState<Recipe[]>([]),
    [redo, restore] = useState<Recipe[]>([]);
  function travel(forward: boolean) {
    const past = forward ? redo : undo;
    if (!past.length || lock.current) return;
    (forward ? remember : restore)((v) => [...v, recipe]);
    (forward ? restore : remember)(past.slice(0, -1));
    set(past[past.length - 1]);
  }
  function update(patch: Partial<Recipe>) {
    if (lock.current) return;
    remember((v) => [...v.slice(-29), recipe]);
    restore([]);
    set({ ...recipe, ...patch });
  }
  const { mode, x, y } = recipe;
  const dimensions = ["Resize", "Crop"].includes(mode);
  const point = ["Cutout", "Heal", "Crop"].includes(mode);
  const [selected, select] = useState(0);
  const generate = useCallback(
    async (folder: Directory) => {
      const output = new File(folder, "edit.png");
      const palette = await processPhoto(
        inputs[selected].file.uri,
        output,
        recipe,
      );
      if (recipe.mode === "Palette" && !palette.length)
        throw Error("No opaque colors found.");
      return { output, palette };
    },
    [inputs, recipe, selected],
  );
  const current = usePreview(inputs.length ? generate : undefined);
  const colors = current?.value?.palette ?? [];
  const preview = mode === "Palette" ? undefined : current?.value?.output;
  async function save() {
    library.create({ idempotent: true });
    let count = 0;
    for (const input of inputs) {
      if (!active.current) return;
      status("Saving " + (count + 1) + " of " + inputs.length);
      const temp =
        count === selected && preview
          ? preview
          : new File(dir, "batch" + count + ".png");
      if (temp !== preview) await processPhoto(input.file.uri, temp, recipe);
      const out = new File(
        library,
        Date.now() + "-" + mode.toLowerCase() + "-" + (count + 1) + ".png",
      );
      await temp.copy(out);
      opened(out.name);
      if (temp !== preview) temp.delete();
      count++;
    }
    showDialog("Saved on device", count + " PNG file(s)");
  }
  const tool = toolById(
    mode === "Palette"
      ? "palette"
      : mode === "Unblend"
        ? "unblend"
        : id === "unblend" || id === "palette"
          ? "studio"
          : id,
    "studio",
  );
  function chooseImages() {
    run(async () => {
      const result = await pick(mode === "Palette" ? "palette" : "studio", dir);
      if (!result) return;
      const info = await RNImage.getSize(result[0].file.uri);
      remember([]);
      restore([]);
      select(0);
      choose(result);
      aspect(info.width / info.height);
    });
  }
  if (!inputs.length)
    return (
      <Picker
        tool={tool}
        busy={!!busy}
        onPress={chooseImages}
        choices={
          id !== "palette" && id !== "unblend"
            ? effects.map((name, i) => ({
                label: name,
                value: name,
                icon: effectIcons[i],
              }))
            : undefined
        }
        selected={mode}
        onSelect={(v) => update({ mode: v })}
      />
    );
  return (
    <WorkspacePage tool={tool} active={!!inputs.length}>
      <ElasticScroll
        key={inputs.length ? "editing" : "picker"}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={editorPad}
      >
        {!!inputs.length && (
          <>
            <FileStrip
              file={inputs[selected].file}
              group={tool.group}
              icon={tool.icon}
              change={chooseImages}
              disabled={!!busy}
              detail={
                inputs.length > 1
                  ? "Photo " + (selected + 1) + " of " + inputs.length
                  : undefined
              }
            />
            {inputs.length > 1 && (
              <View style={s.row}>
                {inputs.map((item, i) => (
                  <Button
                    key={item.file.uri}
                    disabled={!!busy}
                    style={{
                      flex: 1,
                      opacity: selected === i ? 1 : 0.62,
                      borderRadius: 12,
                      overflow: "hidden",
                    }}
                    label={"Preview image " + (i + 1)}
                    onPress={() =>
                      run(async () => {
                        const info = await RNImage.getSize(item.file.uri);
                        aspect(info.width / info.height);
                        select(i);
                      })
                    }
                  >
                    <Image source={item.file.uri} style={{ height: 48 }} />
                    {selected === i && (
                      <Ionicons
                        name="checkmark-circle"
                        color="#FFFFFF"
                        size={18}
                        style={{
                          position: "absolute",
                          right: 4,
                          top: 4,
                          backgroundColor: "#162033",
                          borderRadius: 10,
                        }}
                      />
                    )}
                  </Button>
                ))}
              </View>
            )}
            <Comparison
              original={
                point ? (
                  <View style={{ flex: 1, justifyContent: "center" }}>
                    <Pressable
                      disabled={!!busy}
                      onLayout={(e) => (bounds.current = e.nativeEvent.layout)}
                      onPress={(e) =>
                        update({
                          x: e.nativeEvent.locationX / bounds.current.width,
                          y: e.nativeEvent.locationY / bounds.current.height,
                        })
                      }
                      style={{
                        aspectRatio: ratio,
                        width: "100%",
                        maxWidth: 203 * ratio,
                        alignSelf: "center",
                        backgroundColor: "#D3D3D3",
                        borderRadius: 22,
                        overflow: "hidden",
                      }}
                    >
                      <Image
                        pointerEvents="none"
                        source={inputs[selected].file.uri}
                        style={{ flex: 1 }}
                        cachePolicy="none"
                        contentFit={"fill"}
                      />
                      {point && (
                        <View
                          pointerEvents="none"
                          style={{
                            position: "absolute",
                            left: (100 * x + "%") as `${number}%`,
                            top: (100 * y + "%") as `${number}%`,
                            margin: -10,
                            width: 20,
                            height: 20,
                            backgroundColor: "#0009",
                            borderRadius: 10,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Ionicons name="add" size={18} color="white" />
                        </View>
                      )}
                    </Pressable>
                  </View>
                ) : (
                  <Picture file={inputs[selected].file} />
                )
              }
            >
              {preview ? (
                <Picture file={preview} />
              ) : colors.length ? (
                <View style={{ flex: 1 }}>
                  {colors.map((color, i) => (
                    <View key={i} style={{ flex: 1, backgroundColor: color }} />
                  ))}
                </View>
              ) : (
                <Pending error={current?.error} />
              )}
            </Comparison>

            <Panel
              title={mode === "Palette" ? "Palette" : mode}
              icon="options-outline"
              action={
                <View style={{ flexDirection: "row", gap: 5 }}>
                  <Round
                    icon="arrow-undo-outline"
                    label="Undo"
                    tint="#F0EDE4"
                    disabled={!undo.length || !!busy}
                    onPress={() => travel(false)}
                  />
                  <Round
                    icon="arrow-redo-outline"
                    label="Redo"
                    tint="#F0EDE4"
                    disabled={!redo.length || !!busy}
                    onPress={() => travel(true)}
                  />
                </View>
              }
            >
              <Options
                scroll
                items={effects.map((name, i) => [name, name, effectIcons[i]])}
                value={mode}
                select={(mode) => update({ mode })}
                tint={tones[tool.group]}
              />
              {mode === "Unblend" && (
                <>
                  <Text style={s.sub}>
                    Reverse a known watermark with the original transparent PNG
                    overlay, positioned on a canvas the same size as the image.
                    Opaque regions cannot be restored.
                  </Text>
                  <Button
                    disabled={!!busy}
                    style={s.card}
                    onPress={() =>
                      run(async () => {
                        const list = await pick(
                          "image",
                          new Directory(dir, "overlay" + Date.now()),
                        );
                        if (!list) return;
                        update({ overlay: list[0].file.uri });
                      })
                    }
                  >
                    <Text style={s.label}>
                      {recipe.overlay
                        ? "Change overlay PNG"
                        : "Choose overlay PNG"}
                    </Text>
                  </Button>
                </>
              )}
              {point && (
                <Text style={s.sub}>
                  Tap the original to set the{" "}
                  {mode === "Cutout"
                    ? "background color to remove. Works best on flat colors."
                    : mode === "Heal"
                      ? "spot to fill from surrounding pixels."
                      : "crop center."}
                </Text>
              )}
              {dimensions ? (
                <>
                  <Options
                    items={[
                      ["512", "512²"],
                      ["1024", "1024²"],
                      ["1280", "16:9"],
                      ["720", "9:16"],
                    ]}
                    value={
                      recipe.height ===
                      (recipe.width === "1280"
                        ? "720"
                        : recipe.width === "720"
                          ? "1280"
                          : recipe.width)
                        ? recipe.width
                        : ""
                    }
                    select={(v) =>
                      update({
                        width: v,
                        height: v === "1280" ? "720" : v === "720" ? "1280" : v,
                      })
                    }
                  />
                  <Text style={s.sub}>
                    Width × height in pixels · up to 2048
                  </Text>
                  <View style={s.row}>
                    {(["width", "height"] as const).map((k) => (
                      <TextInput
                        key={k}
                        accessibilityLabel={k}
                        style={[s.card, { flex: 1, color: s.label.color }]}
                        keyboardType="numeric"
                        value={recipe[k]}
                        onChangeText={(v) => update({ [k]: v })}
                        placeholder={k}
                      />
                    ))}
                  </View>
                </>
              ) : (
                !["Palette", "Mono", "Unblend"].includes(mode) && (
                  <ScaleBar
                    label="Strength"
                    value={Math.round(recipe.amount * 100)}
                    change={(v) => update({ amount: v / 100 })}
                  />
                )
              )}
              {!dimensions && mode !== "Palette" && (
                <Text style={s.sub}>PNG · Up to 960 px</Text>
              )}
            </Panel>
            {colors.map((color, i) => (
              <Button
                key={i}
                style={s.card}
                onPress={() =>
                  run(async () => {
                    await Clipboard.setStringAsync(
                      "--color-" + (i + 1) + ": " + color + ";",
                    );
                    showDialog("CSS copied");
                  })
                }
              >
                <View style={s.row}>
                  <View style={[s.icon, { backgroundColor: color }]} />
                  <Text style={s.label}>{color} · Copy CSS</Text>
                </View>
              </Button>
            ))}
          </>
        )}
        {!!busy && !!inputs.length && (
          <>
            <ActivityIndicator />
            <Text style={s.sub}>{busy}</Text>
          </>
        )}
      </ElasticScroll>
      {!!inputs.length && mode !== "Palette" && (
        <Dock
          group={tool.group}
          disabled={!preview || !!busy}
          label={
            inputs.length > 1
              ? "Save " + inputs.length + " images"
              : "Save image"
          }
          icon="download-outline"
          press={() => run(save)}
          secondary={
            <Round
              icon="refresh-outline"
              label="Reset settings"
              onPress={() =>
                update({
                  amount: 0.5,
                  x: 0.5,
                  y: 0.5,
                  width: "512",
                  height: "512",
                })
              }
            />
          }
        />
      )}
    </WorkspacePage>
  );
}
