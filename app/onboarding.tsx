import React, { useContext, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Wallpaper, darkTiles, night, useTheme } from "../components/Canvas";
import { ink, Motion } from "../components/ui";
import { finishIntro } from "../lib/firstRun";

const slides = [
  {
    title: "Make PDFs yours",
    description:
      "Merge documents, rearrange pages or turn a collection of photos into one PDF.",
    color: "#DBC9FF",
    accent: "#643FAD",
    icon: "documents-outline",
    label: "PDF",
  },
  {
    title: "Give photos a new look",
    description:
      "Crop and retouch photos, convert formats and pick a color palette from any image.",
    color: "#FFE18A",
    accent: "#B44E20",
    icon: "image-outline",
    label: "JPEG",
  },
  {
    title: "Your files stay with you",
    description:
      "ToolNest keeps private copies of imports and edits on this device. Manage them in Recents and Settings.",
    color: "#A5F1D6",
    accent: "#12675D",
    icon: "shield-checkmark-outline",
    label: "Offline",
  },
] as const;

function Illustration({ index, scale }: { index: number; scale: number }) {
  const { dark } = useTheme();
  const item = slides[index];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.art,
        { backgroundColor: item.color },
        dark && darkTiles[index],
      ]}
    >
      <View style={[styles.scene, { transform: [{ scale }] }]}>
        <View style={styles.orbit} />
        <View
          style={[
            styles.paper,
            {
              transform: [{ translateX: -24 }, { rotate: "-16deg" }],
              backgroundColor: dark ? item.color : "#FFFFFFA8",
            },
          ]}
        />
        <View
          style={[
            styles.paper,
            { transform: [{ translateX: 8 }, { rotate: "8deg" }] },
          ]}
        >
          {index === 1 ? (
            <>
              <View style={styles.sky}>
                <View style={styles.sun} />
                <View style={styles.hill} />
                <View
                  style={[
                    styles.hill,
                    { left: 45, top: 57, backgroundColor: "#237768" },
                  ]}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 5 }}>
                {["#91CFFC", "#FFC85B", "#76BB8B", "#237768"].map((color) => (
                  <View
                    key={color}
                    style={{
                      flex: 1,
                      height: 18,
                      borderRadius: 6,
                      backgroundColor: color,
                    }}
                  />
                ))}
              </View>
            </>
          ) : (
            <>
              <Ionicons name={item.icon} color={item.accent} size={52} />
              {[100, 72, 86].map((w) => (
                <View
                  key={w}
                  style={{
                    width: w,
                    height: 7,
                    borderRadius: 6,
                    backgroundColor: "#E6E7EF",
                  }}
                />
              ))}
            </>
          )}
        </View>
        <View style={styles.tag}>
          <Ionicons
            name={index === 2 ? "lock-closed" : "checkmark-circle"}
            color={item.color}
            size={18}
          />
          <Text
            maxFontSizeMultiplier={1}
            style={{ fontWeight: "800", color: "white" }}
          >
            {item.label}
          </Text>
        </View>
        <View style={styles.badge}>
          <Ionicons
            name={
              index === 0
                ? "add"
                : index === 1
                  ? "color-palette-outline"
                  : "folder-open-outline"
            }
            size={29}
            color={ink}
          />
        </View>
        <Ionicons
          name="sparkles"
          size={23}
          color="white"
          style={{ position: "absolute", right: 13, top: 29 }}
        />
      </View>
    </View>
  );
}

export default function Onboarding() {
  const { dark } = useTheme();
  const motion = useContext(Motion);
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const exiting = useRef(false);
  const fg = dark ? night.text : ink;
  const last = page === slides.length - 1;
  function finish() {
    if (exiting.current) return;
    finishIntro();
    exiting.current = true;
    router.replace("/");
  }
  const go = React.useCallback(
    (next: number) => {
      setPage(next);
      pager.current?.scrollTo({ x: width * next, animated: motion });
    },
    [width, motion],
  );
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!page) return false;
      go(page - 1);
      return true;
    });
    return () => back.remove();
  }, [page, go]);
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? night.base : "#F6F3EB" }}
    >
      <Wallpaper subtle />
      <View style={styles.top}>
        <Text
          style={{
            fontWeight: "800",
            fontSize: 23,
            letterSpacing: -1,
            color: fg,
          }}
        >
          ToolNest
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={finish}
          style={styles.skip}
        >
          <Text style={{ fontWeight: "600", color: fg, fontSize: 15 }}>
            Skip
          </Text>
        </Pressable>
      </View>
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        style={{ flex: 1 }}
        scrollEventThrottle={16}
        onLayout={() =>
          pager.current?.scrollTo({ x: width * page, animated: false })
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: offset } } }],
          { useNativeDriver: true },
        )}
        onMomentumScrollEnd={(event) =>
          setPage(
            Math.max(
              0,
              Math.min(
                2,
                Math.round(event.nativeEvent.contentOffset.x / width),
              ),
            ),
          )
        }
      >
        {slides.map((slide, i) => (
          <ScrollView
            key={slide.title}
            style={{ width }}
            contentContainerStyle={styles.slide}
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={page !== i}
            importantForAccessibility={
              page === i ? "auto" : "no-hide-descendants"
            }
          >
            <Animated.View
              style={[
                styles.inner,
                motion && {
                  transform: [
                    {
                      scale: offset.interpolate({
                        inputRange: [
                          (i - 1) * width,
                          i * width,
                          (i + 1) * width,
                        ],
                        outputRange: [0.87, 1, 0.87],
                        extrapolate: "clamp",
                      }),
                    },
                  ],
                },
              ]}
            >
              <Illustration
                index={i}
                scale={Math.min(
                  1.35,
                  (width - 55) / 275,
                  Math.max(0.68, height / 790),
                )}
              />
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                style={[styles.title, { color: fg }]}
              >
                {slide.title}
              </Text>
              <Text
                style={[
                  styles.description,
                  { color: dark ? night.muted : "#484956" },
                ]}
              >
                {slide.description}
              </Text>
            </Animated.View>
          </ScrollView>
        ))}
      </Animated.ScrollView>
      <View style={styles.footer}>
        <View
          accessible
          accessibilityLabel={"Slide " + (page + 1) + " of 3"}
          style={styles.dots}
        >
          {slides.map((s, i) => (
            <View
              key={s.label}
              style={{
                width: page === i ? 26 : 8,
                height: 8,
                borderRadius: 5,
                backgroundColor:
                  page === i ? fg : dark ? "#FFFFFF40" : "#16182A33",
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {page > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous slide"
              onPress={() => go(page - 1)}
              style={[
                styles.back,
                { backgroundColor: dark ? night.field : "white" },
              ]}
            >
              <Ionicons name="arrow-back" size={23} color={fg} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => (last ? finish() : go(page + 1))}
            style={({ pressed }) => [
              styles.next,
              {
                backgroundColor: dark ? slides[page].color : ink,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={{
                color: dark ? ink : "white",
                fontSize: 17,
                fontWeight: "700",
              }}
            >
              {last ? "Get started" : "Next"}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={22}
              color={dark ? ink : "white"}
            />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: {
    paddingHorizontal: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  skip: {
    minWidth: 56,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  slide: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  inner: { alignSelf: "center", maxWidth: 460, width: "100%" },
  art: {
    width: "100%",
    aspectRatio: 1.08,
    borderRadius: 40,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  scene: {
    width: 256,
    height: 250,
    alignItems: "center",
    justifyContent: "center",
  },
  orbit: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "#FFFFFF32",
  },
  paper: {
    position: "absolute",
    width: 142,
    height: 177,
    borderRadius: 20,
    backgroundColor: "white",
    padding: 17,
    gap: 11,
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#332453",
  },
  sky: {
    height: 103,
    borderRadius: 13,
    overflow: "hidden",
    backgroundColor: "#91CFFC",
  },
  sun: {
    position: "absolute",
    width: 25,
    height: 25,
    top: 16,
    right: 14,
    borderRadius: 15,
    backgroundColor: "#FFC85B",
  },
  hill: {
    width: 110,
    height: 110,
    backgroundColor: "#76BB8B",
    transform: [{ rotate: "45deg" }],
    borderRadius: 20,
    position: "absolute",
    left: -25,
    top: 56,
  },
  badge: {
    position: "absolute",
    left: 11,
    top: 49,
    width: 53,
    height: 53,
    backgroundColor: "white",
    borderRadius: 27,
    elevation: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  tag: {
    position: "absolute",
    bottom: 33,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: ink,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 7,
  },
  title: {
    textAlign: "center",
    fontWeight: "800",
    fontSize: 34,
    letterSpacing: -1.3,
    marginTop: 29,
  },
  description: {
    fontSize: 17,
    lineHeight: 25,
    textAlign: "center",
    paddingHorizontal: 7,
    marginTop: 12,
  },
  footer: {
    width: "100%",
    alignSelf: "center",
    maxWidth: 500,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 24,
    paddingTop: 10,
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 7 },
  next: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
    borderRadius: 32,
    padding: 10,
  },
  back: {
    width: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
});
