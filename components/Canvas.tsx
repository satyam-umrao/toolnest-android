import React, { createContext, useContext, useState } from "react";
import {
  Image,
  PixelRatio,
  Platform,
  StyleSheet,
  useColorScheme,
  View,
} from "react-native";
import Storage from "expo-sqlite/kv-store";
import { BlurView } from "expo-blur";

export const night = {
  base: "#0C0D12",
  surface: "#191B26",
  field: "#282C40",
  line: "#444960",
  text: "#FFFFFF",
  muted: "#E4E7F6",
};
export const darkCards = ["#542FAB", "#154E9C", "#006258", "#962958"];
export const darkInks = ["#DCC5FF", "#91E1FF", "#65FFCF", "#FFB3C7"];
const shades = ["#331D6C", "#102B66", "#003D40", "#5B163E"];
export const darkTiles = darkCards.map((color, i) => ({
  backgroundColor: color,
  backgroundImage:
    "linear-gradient(145deg, " + color + " 0%, " + shades[i] + " 100%)",
}));
export const defaults = {
  wallpaper: true,
  glass: true,
  reduced: false,
  privateHome: false,
  format: "jpg",
  quality: "82",
  edge: "1600",
  reading: "auto",
  paging: false,
};
type Preferences = typeof defaults;
function loadPreferences(): Preferences {
  try {
    return {
      ...defaults,
      ...JSON.parse(Storage.getItemSync("preferences") || "{}"),
    };
  } catch {
    return defaults;
  }
}
const Theme = createContext({
  preferences: defaults,
  update: (_patch: Partial<Preferences>) => {
    void _patch;
  },
  dark: false,
  mode: "light",
  change: (_value: string) => {
    void _value;
  },
});
export const useTheme = () => useContext(Theme);
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preferences, setPreferences] = useState(loadPreferences);
  function update(patch: Partial<Preferences>) {
    const next = { ...preferences, ...patch };
    Storage.setItemSync("preferences", JSON.stringify(next));
    setPreferences(next);
  }
  const [mode, set] = useState(
    () => Storage.getItemSync("appearance") || "light",
  );
  const dark = mode === "dark" || (mode === "system" && system === "dark");
  function change(value: string) {
    Storage.setItemSync("appearance", value);
    set(value);
  }
  return (
    <Theme.Provider value={{ dark, mode, change, preferences, update }}>
      {children}
    </Theme.Provider>
  );
}
export type Backdrop = React.RefObject<React.ComponentRef<typeof View> | null>;

// RenderEffect uses pixels. Keep the older RenderScript path within its 25px limit.
const radius =
  Platform.OS === "android" && Platform.Version >= 31
    ? Math.min(67.5, 22 * PixelRatio.get())
    : 25;
// Expo resolves the Android target after mount. Apply the final radius after
// that setup so the native controller doesn't keep its default blur.
export function GlassLayer({ backdrop }: { backdrop: Backdrop }) {
  const { dark } = useTheme();
  const [ready, setReady] = useState(false);
  return (
    <BlurView
      pointerEvents="none"
      blurTarget={backdrop}
      blurMethod="dimezisBlurView"
      onLayout={() => setReady(true)}
      intensity={ready ? 100 : 96}
      blurReductionFactor={ready ? 100 / radius : 4}
      tint={dark ? "systemUltraThinMaterialDark" : "default"}
      style={StyleSheet.absoluteFill}
    />
  );
}
export function SheetGlass({ backdrop }: { backdrop: Backdrop }) {
  const { dark, preferences } = useTheme();
  if (!preferences.glass)
    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: dark ? night.base : "#F6F3EB" },
        ]}
      />
    );
  return (
    <>
      <GlassLayer backdrop={backdrop} />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: dark ? "#0c102537" : "#fff9ed04",
          },
        ]}
      />
    </>
  );
}
export function Wallpaper({
  frost = false,
  subtle = false,
}: {
  frost?: boolean;
  subtle?: boolean;
}) {
  const { dark, preferences } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[styles.canvas, dark && { backgroundColor: night.base }]}
    >
      {preferences.wallpaper && (
        <Image
          source={
            dark
              ? require("../assets/home-dark.png")
              : require("../assets/home-bg.jpg")
          }
          style={[styles.image, subtle && { opacity: dark ? 0.52 : 0.48 }]}
          blurRadius={frost && preferences.glass ? 2 : 0}
          resizeMode="cover"
        />
      )}
      {frost && (
        <View style={styles.frame}>
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: dark ? "#16192899" : "#FFFFFF55" },
            ]}
          />
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  canvas: { ...StyleSheet.absoluteFill, backgroundColor: "#F6F3EB" },
  image: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  frame: {
    ...StyleSheet.absoluteFill,
    top: 96,
    left: 8,
    right: 8,
    bottom: 10,
    borderRadius: 34,
    overflow: "hidden",
  },
});
