import React from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Tabs, router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/tabs";
import { Ionicons } from "@expo/vector-icons";
import { Motion } from "../../components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  SearchProvider,
  useSearchMotion,
  tween,
} from "../../components/SearchMotion";

const tabs = [
  ["index", "Home", "home-outline"],
  ["tools", "Tools", "construct-outline"],
  ["settings", "Settings", "settings-outline"],
] as const;

const diameter = 64;
const width = 120;
const travel = (width - diameter) / 2;
const iconOffset = 28;
const ease = Easing.bezier(0.32, 0, 0.2, 1);

function useDockMotion(open: boolean) {
  const motion = React.useContext(Motion);
  const [progress] = React.useState(() => new Animated.Value(open ? 1 : 0));
  const last = React.useRef(open);
  React.useLayoutEffect(() => {
    const toValue = open ? 1 : 0;
    const changed = last.current !== open;
    last.current = open;
    if (!motion || !changed) {
      progress.setValue(toValue);
      return;
    }
    // Native timing continues from the current position when a tap reverses it.
    const animation = Animated.timing(progress, {
      toValue,
      duration: open ? 260 : 270,
      easing: ease,
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [motion, open, progress]);

  return React.useMemo(() => {
    const slide = (from: number) => ({
      transform: [{ translateX: tween(progress, [0, 1], [from, 0]) }],
    });
    return {
      left: slide(-travel),
      right: slide(travel),
      bridge: { transform: [{ scaleX: tween(progress, [0, 1], [1, 0.02]) }] },
      shadow: {
        transform: [{ scaleX: tween(progress, [0, 1], [width / diameter, 1]) }],
      },
      home: {
        opacity: tween(progress, [0, 0.54], [1, 0]),
        transform: [
          { translateX: tween(progress, [0, 1], [-iconOffset, 0]) },
          { scale: tween(progress, [0, 0.6], [1, 0.65]) },
        ],
      },
      plus: slide(iconOffset),
      disc: {
        opacity: tween(progress, [0.18, 0.82], [1, 0]),
        transform: [{ scale: tween(progress, [0.15, 0.9], [1, 0.68]) }],
      },
      glyph: {
        transform: [
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", "45deg"],
            }),
          },
          { scale: tween(progress, [0, 1], [1, 1.12]) },
        ],
      },
    };
  }, [progress]);
}

function Dock({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { open, close, category } = useSearchMotion();
  const anim = useDockMotion(open);
  const route = state.routes.find((r) => r.name === "index")!;
  const focused = state.routes[state.index].name === "index";
  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: Math.max(16, bottom) }]}
    >
      {/* Only the middle stretches. The ends stay circular at every width. */}
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.visual}
      >
        <Animated.View style={[styles.shadow, anim.shadow]} />
        <Animated.View style={[styles.cap, anim.left]} />
        <Animated.View style={[styles.bridge, anim.bridge]} />
        <Animated.View style={[styles.cap, anim.right]} />
        <Animated.View
          style={[
            styles.item,
            focused ? styles.active : styles.muted,
            anim.home,
          ]}
        >
          <Ionicons
            name="home-outline"
            size={24}
            color={focused ? "#090909" : "#FFFFFF"}
          />
        </Animated.View>
        <Animated.View style={[styles.item, anim.plus]}>
          <Animated.View style={[styles.item, styles.muted, anim.disc]} />
          <Animated.View style={anim.glyph}>
            <Ionicons name="add" size={30} color="#FFF" />
          </Animated.View>
        </Animated.View>
      </View>
      {/* Keep the center hit target mounted so an early reversal isn't lost
          while Android commits the sheet and its accessibility tree. */}
      <Pressable
        accessible={open}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? "yes" : "no-hide-descendants"}
        accessibilityRole="button"
        accessibilityLabel={
          open ? (category === null ? "Close search" : "Close tools") : ""
        }
        style={styles.close}
        onPress={close}
      />
      {!open && (
        <>
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Home"
            accessibilityState={{ selected: focused }}
            style={[styles.item, { left: width / 2 - iconOffset - 24 }]}
            onPress={() => {
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented) navigateToTab(route.key);
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start a new task"
            style={[styles.item, { right: width / 2 - iconOffset - 24 }]}
            onPress={() => router.navigate("/tools?group=all")}
          />
        </>
      )}
    </View>
  );
}
export default function Layout() {
  const motion = React.useContext(Motion);
  return (
    <SearchProvider>
      <Tabs
        tabBar={(props) => <Dock {...props} />}
        screenOptions={{
          headerShown: false,
          animation: motion ? "fade" : "none",
        }}
      >
        {tabs.map(([name, title]) => (
          <Tabs.Screen key={name} name={name} options={{ title }} />
        ))}
      </Tabs>
    </SearchProvider>
  );
}
const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    alignSelf: "center",
    width,
    height: diameter,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  visual: {
    width,
    height: diameter,
    alignItems: "center",
    justifyContent: "center",
  },
  shadow: {
    position: "absolute",
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    backgroundColor: "#000",
    elevation: 2,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cap: {
    position: "absolute",
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    backgroundColor: "#000",
  },
  bridge: {
    position: "absolute",
    width: travel * 2 + 2,
    height: diameter,
    backgroundColor: "#000",
  },
  item: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  active: { backgroundColor: "#FFF" },
  muted: { backgroundColor: "#303030" },
  close: {
    position: "absolute",
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
  },
});
