import { DialogHost } from "../components/DialogHost";
import { useCallback, useContext, useState } from "react";
import { View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { StartupSplash } from "../components/StartupSplash";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Motion, MotionProvider, paper } from "../components/ui";
import { night, ThemeProvider, useTheme } from "../components/Canvas";
void SplashScreen.preventAutoHideAsync().catch(() => {});
// Hand the centered logo to React Native without a second fading copy.
SplashScreen.setOptions({ duration: 0, fade: false });

function Navigation() {
  const [starting, setStarting] = useState(true);
  const finishStartup = useCallback(() => setStarting(false), []);
  const { dark } = useTheme();
  const motion = useContext(Motion);
  return (
    <View style={{ flex: 1 }} testID={starting ? undefined : "toolnest-splash-ready"}>
      <StatusBar style={!starting && dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: dark ? night.base : paper },
          animation: motion ? "slide_from_right" : "none",
        }}
      />
      {starting && <StartupSplash onFinish={finishStartup} />}
    </View>
  );
}
export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <MotionProvider>
          <DialogHost>
            <Navigation />
          </DialogHost>
        </MotionProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
