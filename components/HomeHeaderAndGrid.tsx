import { showDialog } from "../lib/dialog";
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { night, useTheme } from "./Canvas";

import { Button } from "./ui";
import { Card, categories } from "./ToolCards";
function help() {
  const message =
    "Choose a category to explore its tools. Tap Search to see recent files, then tap again to type. Tap + to browse all tools." +
    (Platform.OS === "web" ? " File processing requires the Android app." : "");
  showDialog("ToolNest", message, [{ text: "Got it" }], "help");
}
function HomeHeaderAndGrid({
  showCategory,
}: {
  showCategory: (index: number) => void;
}) {
  const { dark } = useTheme();
  return (
    <View style={styles.body}>
      <View style={styles.header}>
        <Button
          label="Help"
          style={[styles.button, dark && { backgroundColor: night.surface }]}
          onPress={help}
        >
          <Ionicons
            name="help-circle-outline"
            color={dark ? night.text : "#18181B"}
            size={24}
          />
        </Button>
        <Text style={[styles.brand, dark && { color: "#fff" }]}>ToolNest</Text>
        <Button
          label="Settings"
          style={[styles.button, dark && { backgroundColor: night.surface }]}
          onPress={() => router.navigate("/settings")}
        >
          <Ionicons
            name="settings-outline"
            color={dark ? night.text : "#18181B"}
            size={24}
          />
        </Button>
      </View>
      <View style={styles.grid}>
        {[0, 2].map((start) => (
          <View key={start} style={styles.row}>
            {[start, start + 1].map((i) => (
              <Card
                key={i}
                home
                {...categories[i]}
                onPress={() => showCategory(i)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
export default React.memo(HomeHeaderAndGrid);
const shadow = {
  shadowOpacity: 0.05,
  shadowOffset: { width: 0, height: 2 },
  shadowRadius: 4,
  elevation: 2,
};
const styles = StyleSheet.create({
  body: { paddingHorizontal: 10, paddingBottom: 22 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 20,
  },
  button: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#fff",
    alignItems: "center",
    ...shadow,
  },
  brand: {
    flexShrink: 1,
    fontWeight: "800",
    fontSize: 30,
    letterSpacing: -0.4,
    color: "#111827",
    textAlign: "center",
  },
  grid: { gap: 6 },
  row: { flexDirection: "row", gap: 6 },
});
