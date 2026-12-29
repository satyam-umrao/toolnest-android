import { useState, useContext } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Motion, Search } from "./ui";
import { darkInks, night, useTheme, type Backdrop, SheetGlass } from "./Canvas";
import { categories, ToolGrid, ToolViewport } from "./ToolCards";
import { useSearchMotion } from "./SearchMotion";
export default function CategorySheet({
  index,
  backdrop,
}: {
  index: number;
  backdrop: Backdrop;
}) {
  const { dark } = useTheme();
  const category = categories[index] ?? categories[0];
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const motion = useContext(Motion);
  const [query, setQuery] = useState("");
  const [searching, search] = useState(false);
  const { expandAnim: progress, open: visible, close } = useSearchMotion();
  const [dragY] = useState(() => new Animated.Value(0));
  const drag = usePanGesture({
    useAnimated: motion,
    activeOffsetY: 6,
    failOffsetX: [-16, 16],
    onUpdate: motion
      ? Animated.event(
          [{ nativeEvent: { handlerData: { translationY: dragY } } }],
          {
            useNativeDriver: true,
          },
        )
      : undefined,
    onDeactivate: ({ translationY, velocityY, canceled }) => {
      if (!canceled && (translationY > 90 || velocityY > 1000)) {
        close();
      } else if (motion) {
        Animated.spring(dragY, {
          toValue: 0,
          damping: 25,
          stiffness: 290,
          mass: 0.75,
          useNativeDriver: true,
        }).start();
      }
    },
  });
  const translateY = Animated.add(
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [height, 0],
      extrapolate: "clamp",
    }),
    dragY.interpolate({
      inputRange: [0, height],
      outputRange: [0, height],
      extrapolate: "clamp",
    }),
  );
  const bottom = Math.max(14, insets.bottom);
  return (
    <View pointerEvents={visible ? "auto" : "none"} style={styles.overlay}>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.shade, { opacity: progress }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss tools"
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            maxHeight: "89%",

            transform: [{ translateY }],
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateY: Animated.multiply(translateY, -1) }] },
          ]}
        >
          <SheetGlass backdrop={backdrop} />
        </Animated.View>
        <View renderToHardwareTextureAndroid style={{ flexShrink: 1 }}>
          <ToolViewport
            bottom={bottom + 82}
            controls={
              <>
                <GestureDetector gesture={drag}>
                  <View>
                    <View style={styles.grip} />
                    <View style={styles.header}>
                      <View
                        style={[
                          styles.icon,
                          {
                            backgroundColor: dark
                              ? darkInks[index]
                              : category.color,
                          },
                        ]}
                      >
                        <Ionicons
                          name={category.icon}
                          size={26}
                          color="#121212"
                        />
                      </View>
                      <Text
                        accessibilityRole="header"
                        style={[styles.title, dark && { color: night.text }]}
                      >
                        {category.title}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          searching ? "Hide search" : "Search tools"
                        }
                        style={[
                          styles.searchButton,
                          dark && { backgroundColor: night.field },
                        ]}
                        onPress={() => {
                          search(!searching);
                          setQuery("");
                        }}
                      >
                        <Ionicons
                          name={searching ? "chevron-up" : "search-outline"}
                          size={22}
                          color={dark ? night.text : "#111827"}
                        />
                      </Pressable>
                    </View>
                  </View>
                </GestureDetector>
                {searching && (
                  <View style={styles.search}>
                    <Search
                      placeholder="Search tools"
                      query={query}
                      set={setQuery}
                    />
                  </View>
                )}
              </>
            }
          >
            {(insets) => (
              <ToolGrid
                {...insets}
                query={query}
                group={categories[index] ? index : 0}
              />
            )}
          </ToolViewport>
        </View>
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, justifyContent: "flex-end" },
  shade: { backgroundColor: "rgba(12,14,18,.3)" },
  sheet: {
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    overflow: "hidden",
  },
  grip: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    backgroundColor: "#85765E80",
  },
  header: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: "#111827",
  },

  searchButton: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 23,
    backgroundColor: "#D9CEB77A",
  },
  search: {
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
});
