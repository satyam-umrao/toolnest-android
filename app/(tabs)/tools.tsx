import { useState } from "react";
import { Text, View, StyleSheet } from "react-native";

import { Screen, Search, useStyles } from "../../components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ToolGrid, ToolViewport } from "../../components/ToolCards";

export default function Tools() {
  const s = useStyles();
  const { bottom, top } = useSafeAreaInsets();
  const [query, set] = useState("");
  return (
    <Screen fullBleed>
      <ToolViewport
        initialTop={top + 130}
        bottom={Math.max(bottom, 14) + 82}
        controls={
          <View style={[styles.header, { paddingTop: top + 10 }]}>
            <View style={styles.row}>
              <Text style={s.title}>All tools</Text>
            </View>
            <Search query={query} set={set} placeholder="Search tools" />
          </View>
        }
      >
        {(insets) => <ToolGrid {...insets} query={query} />}
      </ToolViewport>
    </Screen>
  );
}
const styles = StyleSheet.create({
  header: { padding: 16, gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
