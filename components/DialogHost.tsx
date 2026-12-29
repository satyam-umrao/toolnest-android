import React, {
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { BlurTargetView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Motion, ink } from "./ui";
import { GlassLayer, useTheme, night, type Backdrop } from "./Canvas";
import { currentDialog, subscribe, dismiss, type Dialog } from "../lib/dialog";

const variants = {
  help: ["help-buoy-outline", "#91E1FF"],
  reset: ["refresh-outline", "#CEB6FF"],
  bookmarks: ["bookmark-outline", "#FFB1BC"],
  success: ["checkmark-done-outline", "#79EAC7"],
  file: ["document-outline", "#91E1FF"],
  error: ["alert-circle-outline", "#FFB1BC"],
  info: ["information-circle-outline", "#CEB6FF"],
} as const;

export function DialogHost({ children }: { children: React.ReactNode }) {
  const dialog = useSyncExternalStore(subscribe, currentDialog, currentDialog);
  const target = useRef<React.ComponentRef<typeof View>>(null);
  return (
    <View style={{ flex: 1 }}>
      <BlurTargetView
        ref={target}
        style={{ flex: 1 }}
        pointerEvents={dialog ? "none" : "auto"}
        accessibilityElementsHidden={!!dialog}
        importantForAccessibility={dialog ? "no-hide-descendants" : "auto"}
      >
        {children}
      </BlurTargetView>
      {dialog && <Popup key={dialog.id} dialog={dialog} target={target} />}
    </View>
  );
}

function Popup({ dialog, target }: { dialog: Dialog; target: Backdrop }) {
  const { dark, preferences } = useTheme();
  const motion = useContext(Motion);
  const { top, bottom } = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const [progress] = React.useState(() => new Animated.Value(motion ? 0 : 1));
  useEffect(() => {
    Keyboard.dismiss();
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      dismiss(dialog);
      return true;
    });
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion ? 200 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      back.remove();
      animation.stop();
    };
  }, [dialog, motion, progress]);
  const { title, message, actions, kind } = dialog;
  const destructive =
    actions.some((a) => a.style === "destructive") && kind !== "file";
  const [icon, accent] =
    variants[destructive && kind === "info" ? "error" : kind];
  const fg = dark ? night.text : ink;
  const stacked = actions.length > 2 || fontScale > 1.25 || width < 330;
  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        styles.overlay,
        { paddingTop: top + 12, paddingBottom: bottom + 12, opacity: progress },
      ]}
    >
      <Pressable
        accessible={false}
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: dark ? "#03051088" : "#10152560" },
        ]}
        onPress={() => dismiss(dialog)}
      />
      <Animated.View
        style={[
          styles.card,
          {
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
          },
        ]}
      >
        {preferences.glass && <GlassLayer backdrop={target} />}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: preferences.glass
                ? dark
                  ? "#12162456"
                  : "#FFFDF473"
                : dark
                  ? night.surface
                  : "#FFFDF7",
              backgroundImage:
                "linear-gradient(150deg, " +
                accent +
                (dark ? "36" : "55") +
                " 0%, " +
                accent +
                "00 65%)",
            },
          ]}
        />
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={[styles.badge, { backgroundColor: accent }]}>
            <Ionicons name={icon} size={29} color={ink} />
          </View>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={[styles.title, { color: fg }]}
          >
            {title}
          </Text>
          {!!message && (
            <Text
              style={[styles.message, { color: dark ? "#F0F1FA" : "#343745" }]}
            >
              {message}
            </Text>
          )}
          <View
            style={{
              alignSelf: "stretch",
              gap: 10,
              marginTop: 22,
              flexDirection: stacked ? "column" : "row",
            }}
          >
            {actions.map((action, i) => {
              const primary = i === actions.length - 1;
              const danger = action.style === "destructive";
              return (
                <Pressable
                  key={action.text}
                  accessibilityRole="button"
                  onPress={() => dismiss(dialog, action)}
                  style={({ pressed }) => [
                    styles.button,
                    !stacked && { flex: 1 },
                    {
                      opacity: pressed ? 0.7 : 1,
                      backgroundColor: danger
                        ? "#FFACB8"
                        : primary
                          ? dark
                            ? accent
                            : ink
                          : dark
                            ? "#FFFFFF20"
                            : "#14182710",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.action,
                      {
                        color: danger
                          ? "#511121"
                          : primary
                            ? dark
                              ? ink
                              : "white"
                            : fg,
                      },
                    ]}
                  >
                    {action.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  card: {
    width: "100%",
    maxWidth: 390,
    maxHeight: "100%",
    borderRadius: 32,
    overflow: "hidden",
  },
  content: { padding: 22, paddingTop: 26, alignItems: "center" },
  badge: {
    width: 58,
    height: 58,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.65,
    textAlign: "center",
    marginTop: 16,
  },
  message: { fontSize: 15, lineHeight: 22, marginTop: 9, textAlign: "center" },
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 22,
  },
  action: { fontSize: 16, fontWeight: "700", textAlign: "center" },
});
