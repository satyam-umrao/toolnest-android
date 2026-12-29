import { showDialog } from "../../lib/dialog";
import React, { useCallback, useState } from "react";
import {
  Text,
  View,
  Pressable,
  Switch,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Storage from "expo-sqlite/kv-store";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { ElasticScroll } from "../../components/ElasticScroll";
import {
  Wallpaper,
  darkCards,
  defaults,
  night,
  useTheme,
} from "../../components/Canvas";
import { Options, Panel, Round } from "../../components/EditorKit";
import { useFiles, useStyles, ink } from "../../components/ui";
import { options, report, size } from "../../lib/storage";
import { recentFiles } from "../../lib/history";
import { temporaryBytes, clearTemporary } from "../../lib/temporary";
type Icon = React.ComponentProps<typeof Ionicons>["name"];
function Setting({
  icon,
  title,
  detail,
  enabled,
  toggle,
  press,
  loading,
}: {
  icon: Icon;
  title: string;
  detail?: string;
  enabled?: boolean;
  toggle?: (value: boolean) => void;
  press?: () => void;
  loading?: boolean;
}) {
  const s = useStyles(),
    { dark } = useTheme();
  return (
    <Pressable
      accessibilityRole={toggle ? "switch" : "button"}
      accessibilityState={{ checked: enabled, disabled: loading }}
      disabled={loading}
      onPress={toggle ? () => toggle(!enabled) : press}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.62 : 1 }]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: dark ? night.field : "#F2F0EA" },
        ]}
      >
        <Ionicons name={icon} size={20} color={s.label.color} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.label, { fontSize: 15 }]}>{title}</Text>
        {detail && <Text style={[s.sub, styles.small]}>{detail}</Text>}
      </View>
      {toggle ? (
        <Switch
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onValueChange={toggle}
          value={enabled}
          trackColor={{ true: "#75B881", false: dark ? "#52576B" : "#C8C7C4" }}
          thumbColor="white"
        />
      ) : loading ? (
        <ActivityIndicator />
      ) : (
        <Ionicons name="chevron-forward" size={17} color={s.sub.color} />
      )}
    </Pressable>
  );
}
export default function Settings() {
  const s = useStyles(),
    { mode, change, dark, preferences: p, update } = useTheme();
  const { items, refresh } = useFiles();
  const [olderPage, setOlderPage] = useState<number | null>(null);
  const older = React.useMemo(() => {
    if (!items.length) return [];
    const visible = new Set(recentFiles());
    return items.filter((file) => !visible.has(file.name));
  }, [items]);
  const page = Math.min(olderPage ?? 0, Math.max(0, Math.ceil(older.length / 5) - 1));
  const [temporary, setBytes] = useState<number>(),
    [busy, setBusy] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setOlderPage(null);
      const job = requestIdleCallback(() => {
        try {
          setBytes(temporaryBytes());
        } catch (e) {
          report(e);
        }
      });
      return () => cancelIdleCallback(job);
    }, []),
  );
  async function clear() {
    if (busy) return;
    setBusy(true);
    try {
      const { remaining, removed, failures } = await clearTemporary();
      setBytes(remaining);
      showDialog(
        failures || remaining
          ? "Cleanup incomplete"
          : removed
            ? "Temporary files cleared"
            : "No temporary files left",
        size(removed) +
          " freed · " +
          size(remaining) +
          " remaining. " +
          (failures
            ? "Some caches could not be cleared. Try again after closing open tools."
            : "Saved files were kept."),
        undefined,
        failures || remaining ? "error" : "success",
      );
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  const total = items.reduce((n, f) => n + f.size, 0);
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? night.base : "#F6F3EB" }}
    >
      <Wallpaper subtle />
      <View style={styles.body}>
        <View
          style={[styles.row, { paddingHorizontal: 16, paddingVertical: 8 }]}
        >
          <Round
            icon="chevron-back"
            label="Back to Home"
            onPress={() => router.navigate("/")}
          />
          <Text style={[s.title, { fontSize: 28, flex: 1 }]}>Settings</Text>
          <Round
            icon="refresh-outline"
            label="Reset settings"
            onPress={() =>
              showDialog(
                "Reset settings?",
                "This restores the light theme and default settings. Recent filenames will appear on Home again. Your files and bookmarks stay on this device.",
                [
                  { text: "Cancel" },
                  {
                    text: "Reset",
                    onPress: () => {
                      update(defaults);
                      change("light");
                    },
                  },
                ],
                "reset",
              )
            }
          />
        </View>
        <ElasticScroll
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 15, gap: 15, paddingBottom: 112 }}
        >
          <Panel title="Appearance" icon="color-palette-outline">
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["light", "dark", "system"].map((v, i) => {
                const selected = mode === v;
                return (
                  <Pressable
                    key={v}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => change(v)}
                    style={[
                      styles.mode,
                      {
                        backgroundColor: selected
                          ? dark
                            ? "#493C77"
                            : "#E4DBFF"
                          : dark
                            ? night.field
                            : "#F3F1EC",
                      },
                    ]}
                  >
                    <View
                      style={{
                        height: 50,
                        borderRadius: 12,
                        flexDirection: "row",
                        overflow: "hidden",
                      }}
                    >
                      {[0, 1].map((n) => {
                        const light = v === "light" || (v === "system" && !n);
                        return (
                          <View
                            key={n}
                            style={{
                              flex: 1,
                              backgroundColor: light ? "#FFFEFA" : "#121624",
                              padding: 4,
                              gap: 4,
                            }}
                          >
                            <View
                              style={{
                                flex: 1,
                                borderRadius: 4,
                                backgroundColor: light
                                  ? n
                                    ? "#FFE381"
                                    : "#EAE4C1"
                                  : darkCards[n],
                              }}
                            />
                            <View
                              style={{
                                flex: 1,
                                borderRadius: 4,
                                backgroundColor: light
                                  ? n
                                    ? "#FFCA70"
                                    : "#BFDF89"
                                  : darkCards[n + 2],
                              }}
                            />
                          </View>
                        );
                      })}
                    </View>
                    <Text
                      style={[s.label, { fontSize: 13, textAlign: "center" }]}
                    >
                      {["Light", "Dark", "System"][i]}
                    </Text>
                    {selected && (
                      <Ionicons
                        name="checkmark-circle"
                        color={ink}
                        size={20}
                        style={{
                          position: "absolute",
                          right: 2,
                          top: 2,
                          backgroundColor: "white",
                          borderRadius: 12,
                        }}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
            <Setting
              title="Wallpaper"
              icon="image-outline"
              enabled={p.wallpaper}
              toggle={(wallpaper) => update({ wallpaper })}
            />
            <Setting
              title="Frosted glass"
              icon="layers-outline"
              detail="Turn off blur for lighter rendering."
              enabled={p.glass}
              toggle={(glass) => update({ glass })}
            />
            <Setting
              title="Reduce motion"
              icon="pulse-outline"
              detail="Device motion limits always apply."
              enabled={p.reduced}
              toggle={(reduced) => update({ reduced })}
            />
          </Panel>
          <Panel title="Storage & privacy" icon="shield-checkmark-outline">
            <View
              style={{
                backgroundColor: dark ? "#213A34" : "#E1F1CF",
                borderRadius: 18,
                padding: 14,
                gap: 4,
              }}
            >
              <Text style={s.label}>{size(total)} saved on device</Text>
              <Text style={s.sub}>
                {items.length} private {items.length === 1 ? "file" : "files"} ·{" "}
                {temporary === undefined
                  ? "Checking…"
                  : size(temporary) + " temporary"}
              </Text>
            </View>
            {older.length > 0 && (
              <>
                <Setting
                  title={olderPage === null ? "Manage older copies" : "Hide older copies"}
                  detail={older.length + " outside Recents. Select a copy to export or delete it."}
                  icon="folder-outline"
                  press={() => setOlderPage(olderPage === null ? 0 : null)}
                />
                {olderPage !== null && (
                  <>
                    {page > 0 && <Setting title="Previous copies" icon="arrow-up-outline" press={() => setOlderPage(page - 1)} />}
                    {older.slice(page * 5, page * 5 + 5).map((file) => (
                      <Setting key={file.uri} title={file.name} detail={size(file.size)} icon="document-outline" press={() => options(file, refresh)} />
                    ))}
                    {(page + 1) * 5 < older.length && <Setting title="Next copies" icon="arrow-down-outline" press={() => setOlderPage(page + 1)} />}
                  </>
                )}
              </>
            )}
            <Setting
              title={busy ? "Clearing…" : "Clear temporary files"}
              detail="Remove cached previews and working copies. Keep saved files."
              icon="trash-outline"
              press={clear}
              loading={busy}
            />
            <Setting
              title="Hide recent filenames"
              detail="Show names only when you expand Recents."
              icon="eye-off-outline"
              enabled={p.privateHome}
              toggle={(privateHome) => update({ privateHome })}
            />
          </Panel>
          <Panel title="Image export defaults" icon="images-outline">
            <Text style={s.sub}>For Edit image and Convert image</Text>
            <Options
              items={[
                ["jpg", "JPEG"],
                ["png", "PNG"],
                ["webp", "WebP"],
              ]}
              value={p.format}
              select={(format) => update({ format })}
            />
            <Text style={s.label}>Longest edge</Text>
            <Options
              items={["640", "1024", "1600", "2048"].map((v) => [v, v + " px"])}
              value={p.edge}
              select={(edge) => update({ edge })}
            />
            <Text style={s.label}>JPEG and WebP quality</Text>
            <Options
              items={["60", "82", "95"].map((v) => [v, v + "%"])}
              value={p.quality}
              select={(quality) => update({ quality })}
            />
          </Panel>
          <Panel title="Reading" icon="book-outline">
            <Text style={s.label}>Document background</Text>
            <Options
              items={[
                ["auto", "Theme"],
                ["plain", "Paper"],
                ["warm", "Sepia"],
                ["night", "Night"],
              ]}
              value={p.reading}
              select={(reading) => update({ reading })}
            />
            <Setting
              title="Swipe PDF pages"
              detail="Open PDFs one page at a time."
              icon="albums-outline"
              enabled={p.paging}
              toggle={(paging) => update({ paging })}
            />
            <Setting
              title="Clear bookmarks"
              icon="bookmark-outline"
              detail="Forget saved pages and document positions."
              press={() =>
                showDialog(
                  "Clear bookmarks?",
                  "This removes saved reading positions from all PDFs and documents. Your files stay on this device.",
                  [
                    { text: "Cancel" },
                    {
                      text: "Clear",
                      style: "destructive",
                      onPress: () => {
                        try {
                          const keys = Storage.getAllKeysSync().filter((k) =>
                            k.startsWith("bookmark:"),
                          );
                          for (const key of keys) Storage.removeItemSync(key);
                          showDialog(
                            keys.length
                              ? "Bookmarks cleared"
                              : "No saved bookmarks",
                            undefined,
                            undefined,
                            "success",
                          );
                        } catch (e) {
                          report(e);
                        }
                      },
                    },
                  ],
                  "bookmarks",
                )
              }
            />
          </Panel>
          <Panel title="About ToolNest" icon="information-circle-outline">
            <Setting
              title="Privacy policy"
              icon="lock-closed-outline"
              press={() => router.push("/policies?section=privacy")}
            />
            <Setting
              title="Terms and conditions"
              icon="document-text-outline"
              press={() => router.push("/policies?section=terms")}
            />
            <Setting
              title="Open-source software"
              icon="code-slash-outline"
              press={() => router.push("/policies?section=libraries")}
            />
          </Panel>
          <Text style={[s.sub, { textAlign: "center" }]}>
            ToolNest · Version {Constants.expoConfig?.version}
          </Text>
        </ElasticScroll>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  body: { flex: 1, maxWidth: 640, width: "100%", alignSelf: "center" },
  row: { flexDirection: "row", gap: 11, alignItems: "center", minHeight: 48 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  small: { fontSize: 13, lineHeight: 18 },
  mode: { flex: 1, borderRadius: 17, padding: 8, gap: 6 },
});
