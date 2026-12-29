import { useOpenTool } from "./useOpenTool";
import React, {
  useState,
  useEffect,
  useCallback,
  useContext,
  createContext,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { night as palette, Wallpaper, useTheme } from "./Canvas";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { files } from "../lib/storage";
import { tools, colors, type Tool } from "../lib/tools";
import type { File } from "expo-file-system";
export const ink = "#111827",
  paper = "#EAE7DD",
  accent = "#975019";
export const Motion = createContext(false);
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { preferences } = useTheme();
  const [reduce, set] = useState(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => sub.remove();
  }, []);
  return (
    <Motion.Provider value={!reduce && !preferences.reduced}>
      {children}
    </Motion.Provider>
  );
}
export function Button({
  children,
  onPress,
  style,
  label,
  disabled = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const motion = useContext(Motion);
  function press(toValue: number) {
    Animated.timing(scale, {
      toValue,
      duration: toValue === 1 ? 155 : 85,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [{ scale: motion ? scale : 1 }],
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => motion && press(0.96)}
        onPressOut={() => motion && press(1)}
        style={{ flexGrow: 1, justifyContent: "center", minHeight: 48 }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
export function Screen({
  children,
  dock = false,
  fullBleed = false,
}: {
  children: React.ReactNode;
  dock?: boolean;
  fullBleed?: boolean;
}) {
  const { dark } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView
      edges={fullBleed ? ["left", "right"] : ["top", "left", "right"]}
      style={{
        flex: 1,
        backgroundColor: dark ? palette.base : paper,
        paddingBottom: fullBleed
          ? 0
          : dock
            ? Math.max(14, bottom) + 75
            : bottom,
      }}
    >
      <Wallpaper frost={!fullBleed} />
      <View
        style={{ flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" }}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
export function Search({
  query,
  set,
  placeholder,
}: {
  query: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  const { dark } = useTheme();
  const fg = dark ? palette.text : ink;
  return (
    <View
      style={[
        s.row,
        {
          backgroundColor: dark ? palette.field : "#FFFFFFCC",
          paddingHorizontal: 16,
          borderRadius: 30,
        },
      ]}
    >
      <Ionicons name="search-outline" size={21} color={fg} />
      <TextInput
        accessibilityLabel={placeholder}
        style={{ flex: 1, color: fg, fontSize: 16, minHeight: 52 }}
        placeholder={placeholder}
        placeholderTextColor={dark ? palette.muted : "#65677A"}
        value={query}
        onChangeText={set}
      />
      {!!query && (
        <Button label="Clear search" onPress={() => set("")}>
          <Ionicons name="close-circle" size={22} color={fg} />
        </Button>
      )}
    </View>
  );
}
function ToolRow({ tool }: { tool: Tool }) {
  const openTool = useOpenTool();
  const s = useStyles();
  return (
    <Button
      onPress={() =>
        openTool({
          pathname: tool.route ?? "/pdf-tools",
          params: { id: tool.id },
        })
      }
    >
      <View style={s.card}>
        <View style={[s.icon, { backgroundColor: colors[tool.group] }]}>
          <Ionicons name={tool.icon} size={23} color={ink} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>{tool.title}</Text>
          <Text style={s.sub}>{tool.hint}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={s.sub.color} />
      </View>
    </Button>
  );
}
export function Results({ query, group }: { query: string; group?: number }) {
  const s = useStyles();
  const list = tools.filter(
    (t) =>
      (group === undefined || t.group === group) &&
      (t.title + " " + t.hint)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return list.length ? (
    <>
      {list.map((t) => (
        <ToolRow key={t.id} tool={t} />
      ))}
    </>
  ) : (
    <Text style={s.sub}>No matching tools. Try “PDF” or “crop”.</Text>
  );
}
export function useFiles() {
  const [items, set] = useState<File[]>([]);
  const refresh = useCallback(() => set(files()), []);
  useFocusEffect(
    useCallback(() => {
      // Keep synchronous directory and SQLite reads out of the navigation commit.
      const job = requestIdleCallback(refresh, { timeout: 450 });
      return () => cancelIdleCallback(job);
    }, [refresh]),
  );
  return { items, refresh };
}
export function useStyles() {
  return useTheme().dark ? night : s;
}
export const s = StyleSheet.create({
  pad: { padding: 22, gap: 14, paddingBottom: 36 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: "#FFFFFFBD",
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE7CB",
    borderRadius: 16,
  },
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.6, color: ink },
  heading: {
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: ink,
    marginTop: 6,
  },
  label: { fontSize: 16, fontWeight: "700", color: ink },
  sub: { color: "#626477", fontSize: 14, lineHeight: 20 },
  action: { backgroundColor: ink, borderRadius: 18, padding: 5 },
  white: {
    color: "white",
    fontWeight: "700",
    textAlign: "center",
    fontSize: 16,
  },
});
const night = StyleSheet.create({
  ...s,
  card: { ...s.card, backgroundColor: "#202535D9" },
  label: { ...s.label, color: "#FFFFFF" },
  heading: { ...s.heading, color: "#FFFFFF" },
  title: { ...s.title, color: "#FFFFFF" },
  sub: { ...s.sub, color: "#D1D5DF" },
  action: { ...s.action, backgroundColor: "#6740D2" },
});
