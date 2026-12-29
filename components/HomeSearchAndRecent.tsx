import { useOpenTool } from "./useOpenTool";
import { ElasticScroll } from "./ElasticScroll";
import React, { useState, useRef } from "react";
import {
  Animated,
  type ScrollView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { kind, displayName } from "../lib/metadata";
import { darkInks, night, type Backdrop, SheetGlass, useTheme } from "./Canvas";
import { recentFiles } from "../lib/history";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ToolViewport } from "./ToolCards";
import { Ionicons } from "@expo/vector-icons";
import { tween } from "./SearchMotion";
import { useFiles } from "./ui";
import { options } from "../lib/storage";

const filters = ["All", "PDF", "Images", "Docs", "Sheets", "Slides", "ZIP"];
const accents = ["#F5F3EA", "#DBF3D0", "#FFECA4"];
type Props = {
  open: boolean;
  progress: Animated.Value;
  backdrop: Backdrop;
  sheetHeight: number;
  reveal: () => void;
  offset: number;
  travel: number;
  available: number;
};
function HomeSearchAndRecent({
  open,
  progress: a,
  backdrop,
  sheetHeight,
  reveal,
  offset,
  travel,
  available,
}: Props) {
  const openTool = useOpenTool();
  const { dark, preferences } = useTheme();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { items: library, refresh } = useFiles();
  const items = React.useMemo(() => {
    const history = new Set(recentFiles());
    return library
      .filter((file) => history.has(file.name))
      .map((file) => {
        const name = file.name;
        return { file, name, label: displayName(name), type: kind(name) };
      });
  }, [library]);

  const gridRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(0);
  const [filtering, setFiltering] = useState(false);
  function resetScroll() {
    gridRef.current?.scrollTo({ y: 0, animated: false });
  }
  function start(options = false) {
    resetScroll();
    setQuery("");
    setFilter(0);
    setFiltering(options);

    reveal();
  }
  const term = query.trim().toLowerCase();
  const files = React.useMemo(
    () =>
      items.filter(
        (f) =>
          (filter === 0 || f.type === filters[filter]) &&
          f.label.toLowerCase().includes(term),
      ),
    [items, filter, term],
  );
  function expandRecents() {
    start();
  }
  function clearOrOpen() {
    if (items.length) {
      setQuery("");
      setFilter(0);
    } else openTool("/reader");
  }
  function recentCards(full: boolean) {
    const data = full ? files : items.slice(0, 3);
    if (!data.length)
      return (
        <Pressable
          accessibilityRole="button"
          style={[styles.empty, dark && styles.dim]}
          onPress={full ? clearOrOpen : expandRecents}
        >
          <View style={styles.clock}>
            <Ionicons name="time-outline" size={25} color="#895018" />
          </View>
          <View style={styles.fill}>
            <Text style={[styles.emptyTitle, dark && styles.white]}>
              {items.length
                ? "No matching files"
                : full
                  ? "Open a file"
                  : "No recent files yet"}
            </Text>
            <Text style={[styles.note, dark && styles.white]}>
              {items.length
                ? "Tap to clear search and filters."
                : "Files you open or edit will appear here."}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={dark ? "white" : "#695644"}
          />
        </Pressable>
      );
    function card(
      { file, name, label, type }: (typeof items)[number],
      i: number,
    ) {
      return (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={[
            styles.card,
            full ? styles.expandedCard : { width: (width - 48) / 3 },
            dark && styles.dim,
          ]}
          onLongPress={() => options(file, refresh)}
          onPress={() => openTool({ pathname: "/reader", params: { name } })}
        >
          <View style={styles.between}>
            <View
              style={[
                styles.badge,
                full && { height: 38, width: 38, borderRadius: 19 },
                { backgroundColor: dark ? darkInks[i % 4] : accents[i % 3] },
              ]}
            >
              <Ionicons
                name={
                  type === "Images"
                    ? "image-outline"
                    : type === "ZIP"
                      ? "archive-outline"
                      : type === "Sheets"
                        ? "grid-outline"
                        : "document-text-outline"
                }
                size={full ? 21 : 16}
                color="#282322"
              />
            </View>
            <Ionicons
              name="arrow-up-outline"
              style={{ transform: [{ rotate: "45deg" }] }}
              color={dark ? "white" : "#645749"}
              size={16}
            />
          </View>
          <Text
            style={[
              styles.filename,
              full && { fontSize: 15 },
              dark && styles.white,
            ]}
            numberOfLines={2}
            ellipsizeMode="middle"
          >
            {label}
          </Text>
        </Pressable>
      );
    }
    return (
      <View style={full ? styles.expandedCards : styles.cards}>
        {data.map(card)}
      </View>
    );
  }
  const heading = tween(a, [0.3, 0.65], [0, 1]);
  const icon = tween(a, [0.48, 0.65], [0.4, 1]);
  const pop = tween(a, [0.42, 1], [0.78, 1]);
  const fade = tween(a, [0.46, 0.9], [0, 1]);
  return (
    <Animated.View
      style={[
        styles.sheet,

        {
          top: offset,
          minHeight: sheetHeight,
          transform: [{ translateY: tween(a, [0, 1], [0, -travel]) }],
        },
      ]}
    >
      {/* Keep the blur mounted and anchored to Home as tool sheets slide over it. */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateY: tween(a, [0, 1], [-travel, 0]) }] },
        ]}
      >
        <SheetGlass backdrop={backdrop} />
      </Animated.View>
      <Animated.View
        pointerEvents={open ? "none" : "auto"}
        accessibilityElementsHidden={open}
        importantForAccessibility={open ? "no-hide-descendants" : "auto"}
        style={{ opacity: tween(a, [0, 0.25], [1, 0]) }}
      >
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search"
            onPress={() => start()}
            style={[styles.search, dark && { backgroundColor: night.field }]}
          >
            <Ionicons
              name="search-outline"
              size={21}
              color={dark ? night.muted : "#71717A"}
            />
            <Text style={[styles.placeholder, dark && { color: night.muted }]}>
              Search
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter"
            style={styles.filter}
            onPress={() => start(true)}
          >
            <Ionicons name="options-outline" color="white" size={23} />
          </Pressable>
        </View>
        <View style={styles.between}>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => start()}
          >
            <Text style={[styles.heading, dark && { color: "#fff" }]}>
              Recents {"\u203a"}
            </Text>
          </Pressable>
        </View>
        {preferences.privateHome ? (
          <Pressable
            style={[styles.empty, dark && styles.dim]}
            onPress={() => start()}
          >
            <Ionicons
              name="eye-off-outline"
              color={dark ? night.muted : "#534F3F"}
              size={22}
            />
            <Text style={[styles.emptyTitle, dark && styles.white]}>
              Tap to view recent files
            </Text>
          </Pressable>
        ) : (
          recentCards(false)
        )}
        <View style={styles.shortcuts}>
          {(
            [
              ["book-outline", "Reader", "/reader"],
              ["sparkles-outline", "Studio", "/studio"],
            ] as const
          ).map(([icon, label, path]) => (
            <Pressable
              key={path}
              accessibilityRole="button"
              onPress={() => openTool(path)}
              style={[
                styles.shortcut,
                dark && {
                  backgroundColor: path === "/reader" ? "#302552" : "#502339",
                },
              ]}
            >
              <Ionicons
                name={icon}
                size={16}
                color={
                  dark
                    ? path === "/reader"
                      ? darkInks[0]
                      : darkInks[3]
                    : "#674027"
                }
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: dark ? "#fff" : "#292728",
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        importantForAccessibility={open ? "auto" : "no-hide-descendants"}
        accessibilityElementsHidden={!open}
        style={[styles.panel, { height: available, opacity: heading }]}
      >
        <ToolViewport
          bottom={Math.max(14, bottom) + 82}
          initialTop={110}
          controls={
            <View style={{ paddingTop: 14, paddingHorizontal: 14 }}>
              <Animated.Text
                style={[
                  styles.heading,
                  dark && styles.white,
                  {
                    transform: [
                      { translateY: tween(a, [0.3, 0.65], [-16, 0]) },
                    ],
                  },
                ]}
              >
                Recently opened
              </Animated.Text>
              <View style={[styles.row, styles.middle]}>
                <Animated.View
                  style={[
                    styles.field,
                    dark && { backgroundColor: night.field },
                    {
                      flex: 1,
                      transform: [
                        { translateY: tween(a, [0.28, 0.9], [14, 0]) },
                      ],
                    },
                  ]}
                >
                  <Animated.View
                    style={[styles.icon, { transform: [{ scale: icon }] }]}
                  >
                    <Ionicons
                      name="search-outline"
                      size={21}
                      color={dark ? night.muted : "#71717A"}
                    />
                  </Animated.View>
                  <Animated.View style={[styles.fill, { opacity: fade }]}>
                    <TextInput
                      accessibilityLabel="Search recent files"
                      autoFocus={false}
                      editable={open}
                      style={[styles.input, dark && styles.white]}
                      placeholder="Search recent files"
                      placeholderTextColor={dark ? night.muted : "#71717A"}
                      value={query}
                      onChangeText={(text) => {
                        setQuery(text);
                        resetScroll();
                      }}
                    />
                  </Animated.View>
                  {!!query && (
                    <Pressable
                      accessibilityLabel="Clear"
                      hitSlop={8}
                      onPress={() => {
                        setQuery("");
                        resetScroll();
                      }}
                    >
                      <Ionicons
                        name="close-circle"
                        size={22}
                        color={dark ? night.muted : "#71717A"}
                      />
                    </Pressable>
                  )}
                </Animated.View>
                <Animated.View
                  style={{ opacity: fade, transform: [{ scale: pop }] }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Filter results"
                    onPress={() => {
                      resetScroll();
                      if (filtering) setFilter(0);
                      setFiltering((v) => !v);
                    }}
                    style={[styles.filter, styles.peach]}
                  >
                    <Ionicons
                      name="options-outline"
                      size={22}
                      color="#18181B"
                    />
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          }
        >
          {({ top, bottom }) => (
            <ElasticScroll
              ref={gridRef}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              fadingEdgeLength={{ start: top, end: bottom }}
              contentContainerStyle={{
                paddingTop: top,
                paddingBottom: bottom,
                paddingHorizontal: 14,
                gap: 14,
              }}
            >
              {filtering && (
                <View style={styles.filters}>
                  {filters.map((label, i) => (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      accessibilityState={{ selected: i === filter }}
                      onPress={() => {
                        setFilter(i);
                        resetScroll();
                      }}
                      style={[
                        styles.chip,
                        dark && { backgroundColor: night.field },
                        i === filter && styles.peach,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          dark && i !== filter && styles.white,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {recentCards(true)}
            </ElasticScroll>
          )}
        </ToolViewport>
      </Animated.View>
    </Animated.View>
  );
}
export default React.memo(HomeSearchAndRecent);

const styles = StyleSheet.create({
  shortcuts: { flexDirection: "row", gap: 8, marginTop: 14 },
  shortcut: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FFFFFFA6",
    borderRadius: 24,
    minHeight: 46,
  },
  expandedCards: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  expandedCard: {
    width: "48.5%",
    minHeight: 132,
    borderRadius: 24,
    padding: 14,
    gap: 16,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 14,
    paddingTop: 14,
    overflow: "hidden",
  },
  empty: {
    minHeight: 92,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF99",
  },
  clock: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFE4BB",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: "#241F19",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
  },
  dim: { backgroundColor: "#23293AA6" },
  white: { color: "#fff" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  search: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,.82)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    gap: 10,
  },
  placeholder: { fontSize: 16, color: "#71717A" },
  filter: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#F59E42",
    alignItems: "center",
    justifyContent: "center",
  },
  heading: {
    fontSize: 17,
    fontWeight: "700",
    color: "#18181B",
    marginBottom: 10,
    marginLeft: 4,
  },
  cards: { flexDirection: "row", gap: 8, marginHorizontal: -1 },
  card: {
    minHeight: 92,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,.72)",
    padding: 10,
    justifyContent: "space-between",
  },
  between: { flexDirection: "row", justifyContent: "space-between" },
  badge: {
    backgroundColor: "#fff",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  filename: { fontSize: 12, fontWeight: "600", color: "#18181B" },
  panel: { position: "absolute", left: 0, right: 0, top: 0 },
  middle: { justifyContent: "center" },
  field: {
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FFFFFFDF",
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    paddingRight: 12,
  },
  icon: { width: 50, alignItems: "center" },
  fill: { flex: 1 },
  input: { height: 50, color: "#111827", fontSize: 15 },
  peach: { backgroundColor: "#FDBE67" },

  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#F6F3EB",
    borderRadius: 20,
  },
  chipText: { fontSize: 13, color: "#18181B", fontWeight: "600" },
  note: { color: "#655E55", fontSize: 12 },
});
