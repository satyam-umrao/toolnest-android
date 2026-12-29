import { needsIntro } from "../../lib/firstRun";
import { ElasticScroll } from "../../components/ElasticScroll";
import React, { useCallback, useRef, useState } from "react";
import { Redirect, useFocusEffect } from "expo-router";
import { BlurTargetView } from "expo-blur";
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Wallpaper, night, useTheme } from "../../components/Canvas";
import CategorySheet from "../../components/CategorySheet";
import HomeHeaderAndGrid from "../../components/HomeHeaderAndGrid";
import HomeSearchAndRecent from "../../components/HomeSearchAndRecent";
import { useSearchMotion } from "../../components/SearchMotion";

export default function Index() {
  const [firstRun] = useState(needsIntro);
  return firstRun ? <Redirect href="/onboarding" /> : <Home />;
}
function Home() {
  const { dark } = useTheme();
  const { height, width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const { open, show, close, category, showCategory, searchAnim } =
    useSearchMotion();
  useFocusEffect(
    useCallback(() => {
      if (!open) return;
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        close();
        return true;
      });
      return () => {
        listener.remove();
        if (category === null) close();
      };
    }, [open, close, category]),
  );
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const backdrop = useRef<React.ComponentRef<typeof View>>(null);
  const [grid, setGrid] = useState(
    top + 98 + 2 * Math.min(Math.round((width - 36) * 0.47), 178),
  );
  const [viewport, setViewport] = useState(height);
  const travel = Math.min(380, grid - top);
  const space = Math.max(14, bottom) + 90;
  const collapsed = Math.max(viewport - grid, 275 + space);
  const reveal = useCallback(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    show();
  }, [show]);
  return (
    <View style={[styles.root, dark && { backgroundColor: night.base }]}>
      <ElasticScroll
        ref={scroll}
        pointerEvents={category === null ? "auto" : "none"}
        accessibilityElementsHidden={category !== null}
        importantForAccessibility={
          category === null ? "auto" : "no-hide-descendants"
        }
        onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
        scrollEnabled={!open}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.clip,
            { height: open && category === null ? viewport : grid + collapsed },
          ]}
        >
          <BlurTargetView ref={backdrop} style={StyleSheet.absoluteFill}>
            <Wallpaper />
            <View
              onLayout={(e) => setGrid(e.nativeEvent.layout.height)}
              pointerEvents={open ? "none" : "auto"}
              importantForAccessibility={open ? "no-hide-descendants" : "auto"}
              style={{
                paddingTop: top,
              }}
            >
              <HomeHeaderAndGrid showCategory={showCategory} />
            </View>
          </BlurTargetView>
          <HomeSearchAndRecent
            open={open && category === null}
            progress={searchAnim}
            backdrop={backdrop}
            sheetHeight={Math.max(collapsed, viewport - grid + travel)}
            reveal={reveal}
            offset={grid}
            travel={travel}
            available={viewport - grid + travel}
          />
        </View>
      </ElasticScroll>
      {category !== null && (
        <CategorySheet backdrop={backdrop} key={category} index={category} />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F6F3EB" },
  clip: { overflow: "hidden" },
});
