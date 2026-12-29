import { useOpenTool } from "./useOpenTool";
import { renderElasticScroll } from "./ElasticScroll";
import React from "react";
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { tools, type Tool } from "../lib/tools";
import { Motion } from "./ui";
import { night, darkTiles, darkInks, useTheme } from "./Canvas";

export const categories = [
  {
    title: "PDF Tools",
    icon: "documents-outline",
    color: "#EAE4C1",
    hint: "Merge, split, annotate\nand organize pages",
  },
  {
    title: "Image Tools",
    icon: "brush-outline",
    color: "#FFE381",
    hint: "Crop, resize, retouch\nand apply filters",
  },
  {
    title: "Convert",
    icon: "swap-horizontal-outline",
    color: "#BFDF89",
    hint: "PDF, Office, images,\ntext and ZIP files",
  },
  {
    title: "Colors",
    icon: "color-palette-outline",
    color: "#FFCA70",
    hint: "Sample pixels, extract\npalettes and codes",
  },
] as const;

type CardProps = {
  title: string;
  icon: Tool["icon"];
  hint: string;
  color: string;
  onPress: () => void;
  home?: boolean;
};

const AnimatedCard = Animated.createAnimatedComponent(Pressable);
export function Card({
  title,
  icon,
  hint,
  color,
  onPress,
  home = false,
}: CardProps) {
  const { dark } = useTheme();
  const group = categories.findIndex((x) => x.color === color);
  const tint = darkInks[group] ?? night.text;
  const { width } = useWindowDimensions();
  const motion = React.useContext(Motion);
  const [scale] = React.useState(() => new Animated.Value(1));
  function press(down: boolean) {
    if (!motion) return;
    Animated.timing(scale, {
      toValue: down ? 0.965 : 1,
      duration: down ? 85 : 155,
      useNativeDriver: true,
    }).start();
  }
  const edge = Math.min(198, Math.round((width - 26) / 2));
  return (
    <AnimatedCard
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}

      style={[
        styles.card,
        { backgroundColor: color + "E0", minHeight: home ? edge + 6 : edge },
        dark && (darkTiles[group] ?? { backgroundColor: night.surface }),
        { transform: [{ scale: motion ? scale : 1 }] },
      ]}
    >
      <View style={[styles.badge, dark && { backgroundColor: tint }]}>
        <Ionicons name={icon} size={26} color={dark ? "#111327" : "#151515"} />
      </View>
      <Text
        style={[
          styles.title,
          home && styles.homeTitle,
          dark && { color: night.text },
        ]}
      >
        {title}
      </Text>
      <Text style={[styles.hint, dark && { color: night.muted }]}>{hint}</Text>
    </AnimatedCard>
  );
}

const captions: Record<string, string> = {
  read: "Open a document",
  merge: "Combine documents",
  pages: "Choose and arrange pages",
  stamp: "Stamp text on every page",
  rotate: "Turn selected pages",
  optimize: "Reduce file size",
  note: "Add notes and highlights",
  image: "Crop, rotate and resize",
  studio: "Filters, retouch and cutouts",
  unblend: "Use a matching PNG mask",
  viewer: "View photos and artwork",
  photos: "Fit photos to A4 pages",
  text: "Convert TXT or Markdown",
  format: "JPEG, PNG, WebP and GIF",
  reader: "DOCX, EPUB and plain text",
  sheets: "XLSX and CSV files",
  slides: "Read PPTX slide text",
  archive: "Browse and extract files",
  office: "Export text from Office files",
  palette: "Find dominant colors",
  color: "Sample a photo or screenshot",
};
const ToolCard = React.memo(function ToolCard({ item }: { item: Tool }) {
  const openTool = useOpenTool();
  return (
    <Card
      {...item}
      color={categories[item.group].color}
      hint={captions[item.id] ?? item.hint}
      onPress={() =>
        openTool({
          pathname: item.route ?? "/pdf-tools",
          params: { id: item.id },
        })
      }
    />
  );
});
function renderTool({ item }: { item: Tool }) {
  return <ToolCard item={item} />;
}
// Let the list travel behind fixed controls. Only its resting positions need insets.
export function ToolViewport({
  controls,
  children,
  initialTop = 92,
  bottom,
}: {
  controls: React.ReactNode;
  children: (insets: { top: number; bottom: number }) => React.ReactNode;
  initialTop?: number;
  bottom: number;
}) {
  const { dark } = useTheme();
  const [top, setTop] = React.useState(initialTop);
  return (
    <View style={styles.viewport}>
      {children({ top, bottom })}
      <View
        pointerEvents="none"
        style={[
          styles.bottomShadow,
          dark && {
            backgroundImage:
              "linear-gradient(to top, #0C0D12DC 0%, #0C0D1275 42%, #0C0D1200 100%)",
          },
          { height: bottom + 16 },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.topShadow,
          dark && {
            backgroundImage:
              "linear-gradient(to bottom, #0C0D12DA 0%, #0C0D12A6 50%, #0C0D1200 100%)",
          },
          { height: top + 10 },
        ]}
      />
      <View
        style={styles.controls}
        onLayout={(event) => setTop(Math.ceil(event.nativeEvent.layout.height))}
      >
        {controls}
      </View>
    </View>
  );
}
export function ToolGrid({
  group,
  query,
  top = 0,
  bottom = 20,
}: {
  group?: number;
  query: string;
  top?: number;
  bottom?: number;
}) {
  const { dark } = useTheme();
  const term = query.trim().toLowerCase();
  const data = React.useMemo(() => {
    const matches = tools.filter(
      (t) =>
        (group === undefined || t.group === group) &&
        [t.title, t.hint, captions[t.id]]
          .join(" ")
          .toLowerCase()
          .includes(term),
    );
    if (group === undefined) matches.sort((a, b) => a.group - b.group);
    return matches;
  }, [term, group]);
  const empty = (
    <Text style={[styles.empty, dark && styles.light]}>No matching tools</Text>
  );
  return (
    <FlatList
      renderScrollComponent={renderElasticScroll}
      fadingEdgeLength={{ start: top, end: bottom }}
      initialNumToRender={4}
      maxToRenderPerBatch={3}
      windowSize={5}
      numColumns={2}
      data={data}
      keyExtractor={(t) => t.id}
      renderItem={renderTool}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      columnWrapperStyle={styles.row}
      contentContainerStyle={[
        styles.list,
        { paddingTop: top, paddingBottom: bottom },
      ]}
      ListEmptyComponent={empty}
    />
  );
}
const styles = StyleSheet.create({
  viewport: { flexGrow: 1, flexShrink: 1, overflow: "hidden" },
  controls: { position: "absolute", top: 0, left: 0, right: 0 },
  topShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundImage:
      "linear-gradient(to bottom, rgba(246,243,235,0.98) 0%, rgba(246,243,235,0.85) 48%, rgba(246,243,235,0) 100%)",
  },
  bottomShadow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundImage:
      "linear-gradient(to top, rgba(246,243,235,0.92) 0%, rgba(246,243,235,0.52) 45%, rgba(246,243,235,0) 100%)",
  },
  list: { paddingHorizontal: 10, gap: 6 },
  row: { gap: 6 },
  card: {
    flex: 1,
    maxWidth: "50%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 29,
    paddingHorizontal: 9,
    paddingVertical: 16,
    overflow: "hidden",
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFFE6",
    marginBottom: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.65,
    color: "#101010",
    textAlign: "center",
    marginBottom: 8,
  },
  homeTitle: { fontSize: 23, letterSpacing: -0.85 },
  hint: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: "#534F3F",
    textAlign: "center",
  },
  empty: { color: "#534F3F", textAlign: "center", marginTop: 40 },
  light: { color: "#FFF" },
});
