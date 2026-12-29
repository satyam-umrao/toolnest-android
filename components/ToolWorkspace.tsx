import { showDialog } from "../lib/dialog";
import { ElasticScroll } from "./ElasticScroll";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Wallpaper, darkTiles, darkInks, night, useTheme } from "./Canvas";
import { Button, ink, useStyles } from "./ui";
import { details } from "../lib/toolDetails";
import { tools, type Tool } from "../lib/tools";

type Icon = Tool["icon"];
const colors = ["#EBE4C4", "#FFE38A", "#C9E99D", "#FFCC86"];
const groups = ["PDF Tools", "Image Tools", "Convert", "Colors"];
export function toolById(id: string | undefined, fallback: string) {
  return (
    tools.find((t) => t.id === id) ?? tools.find((t) => t.id === fallback)!
  );
}

export function useWorkspaceStyles() {
  const s = useStyles();
  const { dark } = useTheme();
  return {
    ...s,
    pad: styles.pad,
    card: {
      ...s.card,
      backgroundColor: dark ? night.surface : "#FFFFFF",
      borderRadius: 19,
    },
    action: {
      ...s.action,
      backgroundColor: dark ? "#484F66" : ink,
      borderRadius: 28,
    },
    heading: { ...s.heading, fontSize: 19, letterSpacing: -0.4 },
  };
}
export function WorkspacePage({
  tool,
  children,
  active = false,
}: {
  tool: Tool;
  children: React.ReactNode;
  active?: boolean;
}) {
  const { dark } = useTheme();
  const fg = dark ? "#FFF" : ink;
  const d = details[tool.id];
  const circle = [
    styles.circle,
    { backgroundColor: dark ? "#292C39" : "#FFF" },
  ];
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? night.base : "#F6F3EB" }}
    >
      <Wallpaper subtle />
      <View style={styles.nav}>
        <Button
          style={circle}
          label="Back"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        >
          <Ionicons name="chevron-back" color={fg} size={23} />
        </Button>
        <View style={styles.group}>
          {!active && (
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: dark
                    ? darkInks[tool.group]
                    : colors[tool.group],
                },
              ]}
            >
              <Ionicons name={tool.icon} size={16} color={ink} />
            </View>
          )}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.groupName,
              { color: fg },
              active && { fontSize: 21, letterSpacing: -0.7 },
            ]}
          >
            {active ? tool.title : groups[tool.group]}
          </Text>
        </View>
        <Button
          style={circle}
          label="Tool information"
          onPress={() =>
            showDialog(
              tool.title,
              [
                d.intro,
                d.limit,
                ...d.steps,
                "ToolNest keeps private copies of selected files and results on this device.",
              ].join("\n\n"),
            )
          }
        >
          <Ionicons name="information-circle-outline" size={24} color={fg} />
        </Button>
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}
function Artwork({ tool, format }: { tool: Tool; format?: string }) {
  const d = details[tool.id];
  const photo = d.source === "Photo";
  const color = tool.group === 3;
  const accent =
    d.source === "PDF"
      ? "#E15044"
      : d.source === "XLSX"
        ? "#1E805B"
        : d.source === "PPTX"
          ? "#DF683A"
          : "#5267B7";
  const tag =
    format ??
    (tool.id === "merge" ? "2–10" : tool.id === "read" ? "Read" : d.result);
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={styles.art}
    >
      <View
        style={[
          styles.halo,
          {
            width: 184,
            height: 184,
            borderRadius: 92,
            backgroundColor: "#FFFFFF26",
          },
        ]}
      />
      <Ionicons
        name="sparkles"
        color="#FFFFFF"
        size={25}
        style={{ position: "absolute", left: 21, top: 32 }}
      />
      <Ionicons
        name="sparkles"
        color="#FFFFFF"
        size={18}
        style={{ position: "absolute", right: 23, bottom: 33 }}
      />
      <View
        style={[
          styles.page,
          {
            transform: [{ translateX: 19 }, { rotate: "13deg" }],
            backgroundColor: "#FFFFFFAD",
          },
        ]}
      />
      <View
        style={[
          styles.page,
          { transform: [{ translateX: -10 }, { rotate: "-10deg" }] },
        ]}
      >
        {photo ? (
          <View style={styles.picture}>
            <View style={styles.sun} />
            <View
              style={[
                styles.peak,
                { left: -26, top: 48, backgroundColor: "#8EBE87" },
              ]}
            />
            <View
              style={[
                styles.peak,
                { left: 38, top: 52, backgroundColor: "#285D53" },
              ]}
            />
            <View
              style={[
                styles.peak,
                { left: -21, top: 78, backgroundColor: "#438775" },
              ]}
            />
          </View>
        ) : (
          <View style={{ flex: 1, padding: 7, gap: 8 }}>
            <Text
              style={{
                fontSize: 19,
                color: accent,
                fontWeight: "900",
                letterSpacing: -0.8,
              }}
            >
              {d.source}
            </Text>
            {d.source === "XLSX" ? (
              <View style={{ gap: 3 }}>
                {[1, 2, 3, 4].map((i) => (
                  <View
                    key={i}
                    style={{
                      height: 9,
                      backgroundColor: i === 1 ? accent : "#C5E3CE",
                    }}
                  />
                ))}
              </View>
            ) : (
              <>
                <View
                  style={{
                    height: 5,
                    width: "72%",
                    backgroundColor: accent,
                    borderRadius: 5,
                  }}
                />
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      height: 4,
                      width: i === 3 ? "56%" : "95%",
                      backgroundColor: "#DFDFE5",
                      borderRadius: 5,
                    }}
                  />
                ))}
              </>
            )}
          </View>
        )}
      </View>
      <View style={styles.badge}>
        <Ionicons name={tool.icon} size={27} color={ink} />
      </View>
      {color ? (
        <View style={styles.palette}>
          {["#EE7459", "#FFD371", "#86D8AA", "#8689ED"].map((c) => (
            <View
              key={c}
              style={{ width: 17, height: 28, backgroundColor: c }}
            />
          ))}
        </View>
      ) : (
        <View style={styles.tag}>
          <Text style={styles.tagText}>{tag}</Text>
        </View>
      )}
    </View>
  );
}

type Choice = { value: string; label: string; hint?: string; icon?: Icon };
export function Picker({
  tool,
  onPress,
  busy,
  format,
  choices,
  selected,
  onSelect,
}: {
  tool: Tool;
  onPress: () => void;
  busy: boolean;
  format?: string;
  choices?: Choice[];
  selected?: string;
  onSelect?: (key: string) => void;
}) {
  const d = details[tool.id],
    s = useWorkspaceStyles();
  const { dark } = useTheme();
  const color = dark ? darkInks[tool.group] : colors[tool.group];
  const reader = tool.id === "reader";
  const studio = !!choices && !format;
  const notes = reader
    ? [
        "DOCX, EPUB, TXT, Markdown, XML and JSON",
        "XLSX, CSV, PPTX, ZIP, PDF and images",
      ]
    : d.steps;
  const disabled = busy || Platform.OS === "web";
  return (
    <WorkspacePage tool={tool}>
      <ElasticScroll
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View
          style={[
            styles.hero,
            dark ? darkTiles[tool.group] : { backgroundColor: color },
          ]}
        >
          <Artwork tool={tool} format={studio ? selected : format} />
          <Text
            accessibilityRole="header"
            style={[styles.title, dark && { color: night.text }]}
          >
            {tool.title}
          </Text>
          <Text style={[styles.subtitle, dark && { color: night.muted }]}>
            {d.intro}
          </Text>
        </View>
        {choices && onSelect ? (
          <View style={{ gap: 12 }}>
            <View style={styles.headingRow}>
              <Text style={s.heading}>
                {studio ? "Choose an effect" : "Output format"}
              </Text>
            </View>
            <View style={styles.choices}>
              {choices.map(({ value, label, hint, icon }) => {
                const active = value === selected;
                const fg = active ? ink : s.label.color;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => onSelect(value)}
                    style={({ pressed }) => [
                      styles.choice,
                      {
                        backgroundColor: active
                          ? color
                          : s.card.backgroundColor,
                        opacity: pressed ? 0.74 : 1,
                      },
                    ]}
                  >
                    {icon && <Ionicons name={icon} size={20} color={fg} />}
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text
                        style={{
                          fontSize: studio ? 14 : 16,
                          fontWeight: "700",
                          color: fg,
                        }}
                      >
                        {label}
                      </Text>
                      {hint && (
                        <Text
                          style={{
                            fontSize: 12,
                            color: active ? "#364428" : s.sub.color,
                          }}
                        >
                          {hint}
                        </Text>
                      )}
                    </View>
                    {active ? (
                      <Ionicons name="checkmark-circle" size={21} color={ink} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.guide,
              {
                backgroundColor: s.card.backgroundColor,
              },
            ]}
          >
            <Text style={s.heading}>
              {reader ? "Supported files" : "How it works"}
            </Text>
            {notes.map((note, i) => (
              <View key={note} style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: color }]}>
                  {reader ? (
                    <Ionicons
                      name={i ? "albums-outline" : "book-outline"}
                      size={18}
                      color={ink}
                    />
                  ) : (
                    <Text style={{ fontWeight: "700", color: ink }}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    s.label,
                    {
                      fontSize: 15,
                      lineHeight: 21,
                      fontWeight: "500",
                      flex: 1,
                    },
                  ]}
                >
                  {note}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.private}>
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color={s.sub.color}
          />
          <Text style={[s.sub, { fontSize: 13 }]}>
            Processed on this device
          </Text>
        </View>
      </ElasticScroll>
      <View style={styles.footer}>
        <Text style={[s.sub, styles.limit]}>
          {Platform.OS === "web"
            ? "Open ToolNest on Android to use this tool"
            : d.limit}
        </Text>
        <Button
          style={[styles.primary, dark && { backgroundColor: night.field }]}
          disabled={disabled}
          label={d.action}
          onPress={onPress}
        >
          <View style={styles.actionRow}>
            {busy ? (
              <ActivityIndicator color="white" />
            ) : (
              <Ionicons
                name={
                  d.source === "Photo"
                    ? "images-outline"
                    : "folder-open-outline"
                }
                color="white"
                size={22}
              />
            )}
            <Text style={styles.actionText}>
              {busy ? "Opening…" : d.action}
            </Text>
            <View style={[styles.forward, { backgroundColor: color }]}>
              <Ionicons name="arrow-forward" color={ink} size={24} />
            </View>
          </View>
        </Button>
      </View>
    </WorkspacePage>
  );
}
const styles = StyleSheet.create({
  body: { flex: 1, width: "100%", maxWidth: 640, alignSelf: "center" },
  pad: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32, gap: 19 },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 7,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  circle: {
    height: 48,
    width: 48,
    borderRadius: 24,
    alignItems: "center",
    elevation: 1,
    shadowColor: "#705E42",
  },
  group: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    flexDirection: "row",
    paddingHorizontal: 8,
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  groupName: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.3,
    flexShrink: 1,
    textAlign: "center",
  },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 19, gap: 18 },
  hero: {
    borderRadius: 34,
    overflow: "hidden",
    alignItems: "center",
    paddingHorizontal: 17,
    paddingBottom: 24,
  },
  art: {
    height: 177,
    width: 260,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    width: 254,
    height: 254,
    top: -31,
    borderRadius: 127,
  },
  page: {
    position: "absolute",
    width: 103,
    height: 118,
    borderRadius: 17,
    padding: 7,
    backgroundColor: "#FFF",
    elevation: 6,
    shadowColor: "#343526",
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 9,
    shadowOpacity: 0.16,
  },
  picture: {
    flex: 1,
    backgroundColor: "#B1DDF7",
    overflow: "hidden",
    borderRadius: 11,
  },
  sun: {
    position: "absolute",
    width: 26,
    height: 26,
    top: 12,
    left: 48,
    borderRadius: 14,
    backgroundColor: "#FFB744",
  },
  peak: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 18,
    transform: [{ rotate: "45deg" }],
  },
  badge: {
    position: "absolute",
    left: 163,
    top: 27,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#283A34",
    shadowOpacity: 0.16,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
  },
  tag: {
    position: "absolute",
    top: 109,
    left: 133,
    backgroundColor: ink,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    transform: [{ rotate: "7deg" }],
    elevation: 9,
  },
  tagText: { fontWeight: "800", fontSize: 15, color: "white" },
  palette: {
    position: "absolute",
    top: 110,
    left: 130,
    borderRadius: 10,
    overflow: "hidden",
    flexDirection: "row",
    elevation: 9,
    transform: [{ rotate: "8deg" }],
  },
  title: {
    color: ink,
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -1.2,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    color: "#343A31",
    marginTop: 7,
    textAlign: "center",
    maxWidth: 380,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  choice: {
    flexBasis: "46%",
    flexGrow: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 21,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  guide: { padding: 18, gap: 15, borderRadius: 26 },
  step: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  private: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footer: {
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 9,
  },
  limit: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  primary: { backgroundColor: "#12131A", borderRadius: 34, padding: 7 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    gap: 12,
  },
  actionText: { flex: 1, fontSize: 17, color: "#FFF", fontWeight: "700" },
  forward: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
