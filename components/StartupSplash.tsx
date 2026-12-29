import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, useAnimatedValue } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import * as SplashScreen from "expo-splash-screen";
import { useTheme } from "./Canvas";

// Sample the preview's damped springs once for the native animation driver.
function pop(decay: number, frequency: number) {
  return (t: number) => {
    const seconds = t * 0.8;
    const angle = frequency * seconds;
    return t === 1 ? 1 : 1 - Math.exp(-decay * seconds) *
      (Math.cos(angle) + (decay / frequency) * Math.sin(angle));
  };
}

export function StartupSplash({ onFinish }: { onFinish: () => void }) {
  const { preferences } = useTheme();
  const reduced = useReducedMotion() || preferences.reduced;
  const [ready, setReady] = useState(false);
  const logo = useAnimatedValue(0);
  const title = useAnimatedValue(0);
  const opacity = useAnimatedValue(1);

  useEffect(() => {
    // A failed asset load must never trap the user on the launch screen.
    if (!ready) {
      const timeout = setTimeout(() => {
        SplashScreen.hide();
        onFinish();
      }, 2500);
      return () => clearTimeout(timeout);
    }
    SplashScreen.hide();
    if (reduced) {
      onFinish();
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(logo, {
        toValue: 1, duration: 800, easing: pop(8.7, 14), useNativeDriver: true,
      }),
      Animated.timing(title, {
        toValue: 1, delay: 165, duration: 800, easing: pop(10, 15), useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0, delay: 1780, duration: 220, easing: Easing.inOut(Easing.ease), useNativeDriver: true,
      }),
    ]);
    animation.start(({ finished }) => {
      if (finished) onFinish();
    });
    return () => animation.stop();
  }, [ready, reduced, logo, title, opacity, onFinish]);

  return (
    <Animated.View
      testID={ready ? "toolnest-splash-ready" : undefined}
      accessibilityViewIsModal
      style={[styles.cover, { opacity }]}
    >
      <Animated.Image
        source={require("../assets/splash-icon.png")}
        fadeDuration={0}
        onLoadEnd={() => setReady(true)}
        accessible={false}
        style={{
          width: 176,
          height: 176,
          transform: [
            { translateY: logo.interpolate({ inputRange: [0, 1], outputRange: [0, -39] }) },
            // Match the native imageWidth at handoff, then pulse as the title rises.
            { scale: logo.interpolate({
              inputRange: [0, 0.65, 1],
              outputRange: [1, 1.055, 1],
            }) },
          ],
        }}
      />
      <Animated.Text
        allowFontScaling={false}
        style={[styles.title, {
          opacity: title.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }),
          transform: [
            { translateY: title.interpolate({ inputRange: [0, 1], outputRange: [31, 0] }) },
            { scale: title.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) },
          ],
        }]}
      >
        ToolNest
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#F6F3EB",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  title: {
    position: "absolute",
    top: "50%",
    marginTop: 26,
    fontSize: 32,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 40,
    includeFontPadding: false,
  },
});
